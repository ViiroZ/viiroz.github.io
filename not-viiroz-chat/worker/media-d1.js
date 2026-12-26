import {Buffer} from 'node:buffer';

// A D1 row is limited to 2 MB. 384 KiB raw => 512 KiB Base64 per row.
// A 5 MiB file is split into at most 14 rows. The metadata and chunks are
// committed atomically. Base64 avoids D1's byte-array JSON expansion for BLOBs.
export const MEDIA_CHUNK_BYTES=384*1024;
export const MEDIA_QUOTA_BYTES=200*1024*1024;
const MAX_FILE_BYTES=5*1024*1024;

export async function saveMedia(db, asset, bytes){
  if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>MAX_FILE_BYTES)throw new Error('MEDIA_FILE_SIZE_EXCEEDED');
  const statements=[
    db.prepare('INSERT INTO assets(id,owner_id,owner_name,name,mime,width,height,status,created) VALUES(?,?,?,?,?,?,?,?,?)').bind(asset.id,asset.ownerId,asset.ownerName,asset.name,asset.mime,asset.w,asset.h,asset.status,asset.created),
    db.prepare('INSERT INTO asset_media(asset_id,byte_size) VALUES(?,?)').bind(asset.id,bytes.length)
  ];
  const buffer=Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  for(let offset=0,part=0;offset<buffer.length;offset+=MEDIA_CHUNK_BYTES,part++){
    const chunk=buffer.subarray(offset,Math.min(offset+MEDIA_CHUNK_BYTES,buffer.length)).toString('base64');
    statements.push(db.prepare('INSERT INTO asset_chunks(asset_id,part,data) VALUES(?,?,?)').bind(asset.id,part,chunk));
  }
  await db.batch(statements);
}

export async function loadMedia(db,id){
  const meta=await db.prepare('SELECT byte_size FROM asset_media WHERE asset_id=?').bind(id).first();
  if(!meta)return null;
  const size=Number(meta.byte_size);
  if(!Number.isInteger(size)||size<=0||size>MAX_FILE_BYTES)throw new Error('MEDIA_INVALID_METADATA');
  const {results}=await db.prepare('SELECT part,data FROM asset_chunks WHERE asset_id=? ORDER BY part').bind(id).all();
  const expected=Math.ceil(size/MEDIA_CHUNK_BYTES);
  if(!results||results.length!==expected)throw new Error('MEDIA_INCOMPLETE');
  const bytes=Buffer.alloc(size);let offset=0;
  for(let i=0;i<results.length;i++){
    const row=results[i],chunk=Buffer.from(row.data,'base64');
    if(row.part!==i||chunk.length!==Math.min(MEDIA_CHUNK_BYTES,size-offset))throw new Error('MEDIA_INVALID_CHUNK');
    chunk.copy(bytes,offset);offset+=chunk.length;
  }
  if(offset!==size)throw new Error('MEDIA_INCOMPLETE');
  return bytes;
}

export async function deleteMedia(db,id){
  // Explicit deletion also works for a previously initialized metadata table.
  await db.batch([
    db.prepare('DELETE FROM asset_chunks WHERE asset_id=?').bind(id),
    db.prepare('DELETE FROM asset_media WHERE asset_id=?').bind(id),
    db.prepare('DELETE FROM assets WHERE id=?').bind(id)
  ]);
}

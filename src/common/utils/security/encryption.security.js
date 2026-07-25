import crypto from 'node:crypto';
import { ENC_SECRET_KEY, IV_LENGTH } from '../../../../config/config.js';
import { log } from 'node:console';




export const generateEncryption = async (plaintext)=>{
    
    const iv = crypto.randomBytes(IV_LENGTH)
    
    const cipherIV = crypto.createCipheriv('aes-256-cbc', ENC_SECRET_KEY ,iv)
    let cipherText = cipherIV.update(plaintext ,'utf-8' , 'hex') ;
    cipherText += cipherIV.final('hex')


     console.log({iv , ivT:iv.toString('hex') ,cipherIV , cipherText});
     return `${iv.toString('hex')}:${cipherText}`

}

export const generateDecryption = async(cipherText)=>{
  const [iv ,encryptedData ] = cipherText.split(":") ||[]
  const ivLikeBinary = Buffer.from(iv , 'hex')
  let decipherIV =crypto.createDecipheriv('aes-256-cbc',ENC_SECRET_KEY,ivLikeBinary)
  let plaintext = decipherIV.update(encryptedData,'hex', 'utf-8')
  plaintext += decipherIV.final('utf-8')
  console.log({iv , encryptedData , ivLikeBinary,decipherIV ,plaintext});
  return plaintext;
  
}
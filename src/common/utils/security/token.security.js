import { ACCESS_TOKEN_EXPIRES_IN, REFRESH_TOKEN_EXPIRES_IN, SYSTEM_ACCESS_TOKEN_SECRET_KEY, SYSTEM_REFRESH_TOKEN_SECRET_KEY, USER_ACCESS_TOKEN_SECRET_KEY, USER_REFRESH_TOKEN_SECRET_KEY } from "../../../../config/config.js"
import jwt from 'jsonwebtoken'
import { findOne, tokenModel, UserModel } from "../../../DB/index.js"
import { BadRequestException, ConflictException, NotFoundException, UnauthorizedException } from "../response/error.response.js"
import { TokenTypeEnum } from "../../enum/security.enum.js"
import { RoleEnum } from "../../enum/user.enum.js"
import {randomUUID}from 'node:crypto'
import { get, revokeTokenKey } from "../../services/index.js"

export const generateToken = async ({payload={} , secret=USER_ACCESS_TOKEN_SECRET_KEY , options={}}={})=>{
    return jwt.sign(payload , secret , options)
}

export const verifyToken = async ({token={} , secret=USER_ACCESS_TOKEN_SECRET_KEY} ={})=>{
    return jwt.verify(token , secret )
}

export const detectSignatureLevel = async (level)=> {
  let signatures = {accessSignature:undefined , refreshSignature:undefined};
  switch (level) {
    case RoleEnum.Admin:
       signatures = {accessSignature:SYSTEM_ACCESS_TOKEN_SECRET_KEY , refreshSignature:SYSTEM_REFRESH_TOKEN_SECRET_KEY}
      
      break;
       
    default:
      signatures = {accessSignature:  USER_ACCESS_TOKEN_SECRET_KEY , refreshSignature:USER_REFRESH_TOKEN_SECRET_KEY}
      break;
  }
  return signatures
}

export const getTokenSignature = async ({tokenType = TokenTypeEnum.Access, level } ={}) => {
  const {accessSignature,refreshSignature} = await detectSignatureLevel(level)
  let signature = undefined;
  switch (tokenType) {
    case TokenTypeEnum.REfresh:
       signature = refreshSignature
      
      break;
       
    default:
      signature = accessSignature
      break;
  }
  
  return signature
}

export const decodeToken = async({ token , tokenType=TokenTypeEnum.Access } ={})=>{
    const decoded = jwt.decode(token)
   console.log({decodeToken});
   if (!decoded?.aud?.length) {
    throw BadRequestException({massage:"missing token audience"})
    
   }
 const[tokenApproach , level] = decoded.aud || [] 
 console.log({tokenApproach});
 if (tokenType !==tokenApproach) {
    throw ConflictException({massage:`UnExpected token mechanism we expected ${tokenType} while you have used ${tokenApproach}`})
 }
 if (decoded.jti && await get(revokeTokenKey({userId:decoded.sub , jti:decoded.jti })) ) {
   throw UnauthorizedException({massage:"Invalid login session"})
  
 }
   const secret = await getTokenSignature({ tokenType:tokenApproach , level })
   
   const verifiedData = jwt.verify(token ,secret )
   console.log({verifiedData});
    const user  = await findOne({ model: UserModel , filter:{_id:verifiedData.sub }})
   if (!user) {
        throw NotFoundException({massage:"Not register account"})
    }
    console.log({changeCredentialsTime:user.changeCredentialsTime?.getTime() , iat:decoded.iat*1000});
     if (user.changeCredentialsTime && user.changeCredentialsTime?.getTime() >= decoded.iat * 1000) {
        throw UnauthorizedException({massage:"Invalid login session"})
    }
    return { user , decoded}
}

export const createLoginCredentials = async ( user , issuer) =>{
  const {accessSignature,refreshSignature}= await detectSignatureLevel(user.role);

        const jwtid =randomUUID()
        const access_token = await generateToken (
      {
         payload: { sub:user._id},
         secret: accessSignature  ,
         options: {
           issuer,
           audience:[TokenTypeEnum.Access , user.role],
           expiresIn:ACCESS_TOKEN_EXPIRES_IN,
           jwtid
         }
      }
         
    )
      const refresh_token = await generateToken(
       {
         payload: { sub:user._id},
         secret: refreshSignature  ,
         options: {
           issuer,
           audience:[TokenTypeEnum.REfresh , user.role],
           expiresIn:REFRESH_TOKEN_EXPIRES_IN,
           jwtid
         }
      }
         
    )
return {access_token , refresh_token }
}
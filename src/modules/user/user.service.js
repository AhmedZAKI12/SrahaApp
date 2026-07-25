import { tokenModel } from "../../DB/index.js"
import { createOne, deleteMany } from "../../DB/database.repository.js"
import { ACCESS_TOKEN_EXPIRES_IN, REFRESH_TOKEN_EXPIRES_IN } from "../../../config/config.js"
import { createLoginCredentials, ConflictException, compareHash, generateEncryption, generateHash } from "../../common/utils/index.js"
import { logoutEnum } from "../../common/enum/security.enum.js"
import { baseRevokeTokenKey, deleteKey, keys, revokeTokenKey, set } from "../../common/services/index.js"

const createRevokeToken = async ({userId, jti ,ttl}) =>{
      await set({
                key:revokeTokenKey({ userId , jti}),
                value:jti,
                ttl
            })
            return

}

export const logout = async ( {flag} , user ,{ jti, iat, sub}) =>{

    let status =200
    switch (flag) {
        case logoutEnum.All:
            user.changeCredentialsTime = new Date()
            await user.save()

            await deleteKey(await keys(baseRevokeTokenKey(sub)))
            break;
    
        default:
            
            await createRevokeToken({
                  userId:sub,
                 jti,
                 ttl: iat + REFRESH_TOKEN_EXPIRES_IN

   })
            status = 201
            break;
    }
 
    return status

}


export const profileImage = async (file , user) =>{
    user.profilePicture = file.finalPath
    await user.save()
 
 return user

}

export const profileCoverImage= async (files , user) =>{
    user.coverProfilePicture  = files.map(file => file.finalPath)
    await user.save()
 
 return user

}


export const profile = async (user) =>{
 
 return user

}

export const rotateToken = async (user, {jti,sub ,iat},issuer)=>{

    if ((iat + ACCESS_TOKEN_EXPIRES_IN)*1000 >= Date.now()+ (30000)) {
        throw ConflictException({massage:"current access token still valid"})
        
    }
    
   await createRevokeToken({
    userId:sub,
    jti,
    ttl: iat + REFRESH_TOKEN_EXPIRES_IN

   })
    
    return createLoginCredentials (user , issuer)
}
  
 export const updatePassword = async ({oldPassword, password}, user, issuer) =>{

    if (!await compareHash({plaintext: oldPassword, cipherText: user.password})) {
        throw ConflictException({ massage: "Invalid old password"})
    }

    for (const hash of user.oldPassword || []) {
        
        if (await compareHash({plaintext: password, cipherText: hash})) {
        throw ConflictException({ massage: "This password is already used before"})
    }
        
        
    }
    user.oldPassword.push(user.password)
    user.password = await generateHash({plaintext: password})
    user.changeCredentialsTime= new Date()
    await user.save()

    await deleteKey(await keys(baseRevokeTokenKey(user._id)))
    return await createLoginCredentials(user , issuer)

}
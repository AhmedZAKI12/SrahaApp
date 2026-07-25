
import { UserModel , createOne, findOne, findOneAndUpdate, updateOne} from "../../DB/index.js";

import {BadRequestException, ConflictException, NotFoundException , compareHash, createLoginCredentials, createNumberOtp, emailEvent, emailTemplate, generateEncryption, generateHash, sendEmail } from '../../common/utils/index.js'

import { providerEnum } from "../../common/enum/user.enum.js";

import {  baseRevokeTokenKey, blockOtpKey, deleteKey, get, incr, keys, maxAttemptOtpKey, otpKey, set, ttl } from "../../common/services/redis.service.js";
import { EmailEnum } from "../../common/enum/email.enum.js";
import { title } from "node:process";
import { ifError } from "node:assert";


const sendEmailOtp = async({email , subject , title} = {})=>{

    const isBlockedTTL = ttl(blockOtpKey({email , subject}))
    if (isBlockedTTL>0) {
    throw BadRequestException({massage:`sorry we cannot request new otp while are blocked please again after ${remainingOtpTTL}` })
   }
   
    const remainingOtpTTL = ttl(otpKey(email , subject))
       if (remainingOtpTTL>0) {
    throw BadRequestException({massage:`sorry we cannot request new otp while current orp still active please try again after ${remainingOtpTTL}` })
   }
   
    const maxTrial = await get(maxAttemptOtpKey({email , subject}))
    if (maxTrial >=3) {
        await set({
            key:blockOtpKey({email , subject}),
            value:1,
            ttl:7*60
        })
        throw BadRequestException({massage:`you have reached the max trial` })
   
        
    }

    const code = await createNumberOtp()
    await set({ 
        key:otpKey({email , subject}) ,
         value: await generateHash({plaintext:`${code}` }),
         ttl:120
    })
    emailEvent.emit("sendEmail", async()=>{
         await sendEmail ({
        to: email,
        subject:"Confirm-Email",
        html:emailTemplate({code , title})
    })

    })
    await incr(maxAttemptOtpKey({ email ,subject  }))
}


export const signup = async (inputs)=>{

    const { username , email ,password , phone } =inputs;

    const checkUserExist = await findOne({
        model:UserModel,
        filter:{email}
    })
    if (checkUserExist) {
        throw ConflictException ({massage:'Email exist'})
        
    }
   
    const user =await createOne({
        model:UserModel,
        data: { 
        username ,
        email,
        password: await generateHash ({ plaintext:password }) ,
        phone: await generateEncryption(phone)
     }
    })


   await sendEmailOtp({email , subject:EmailEnum.ConfirmEmail , title:"Verify Email"})


return user
}

export const confirmEmail = async (inputs)=>{

    const { email ,otp } =inputs;

    const account = await findOne({
        model:UserModel,
        filter:{
            email, 
            confirmEmail:{ $exists: false} ,
             provider:providerEnum.System}
    })
    if (!account) {
        throw NotFoundException ({massage:'fail to find matching account'})
        
    }

     const hashOtp = await get(otpKey({email ,subject: EmailEnum.ConfirmEmail}))
   if (!hashOtp) {
    throw NotFoundException({massage:"Expired otp"})
   
   }
   if (!await compareHash({ plaintext: otp , cipherText: hashOtp})) {
    throw ConflictException({massage:"Invalid otp" })
    
   }
    account.confirmEmail = new Date()
    await account.save()
    
    await deleteKey(otpKey({ email }))
    return
}

export const  resendConfirmEmail = async (inputs)=>{

    const { email  } =inputs;

    const account = await findOne({
        model:UserModel,
        filter:{
            email, 
            confirmEmail:{ $exists: false} ,
             provider:providerEnum.System}
    })
    if (!account) {
        throw NotFoundException ({massage:'fail to find matching account'})
        
    }

    await sendEmailOtp({ email, subject: EmailEnum.ConfirmEmail, title: "Verify Email"})
    return
}

export const requestForgotPasswordOtp = async (inputs)=>{

    const { email  } =inputs;

    const account = await findOne({
        model:UserModel,
        filter:{
            email, 
            confirmEmail:{ $exists: false} ,
             provider:providerEnum.System}
    })
    if (!account) {
        throw NotFoundException ({massage:'fail to find matching account'})
        
    }

    await sendEmailOtp({ email, subject: EmailEnum.ForgotPassword, title: "Reset Code"})
    return
}

export const verifyForgotPasswordOtp = async (inputs)=>{

    const { email ,otp } =inputs;

   const hashOtp = await get(otpKey({ email, subject: EmailEnum.ForgotPassword }))
   if (!hashOtp) {
    throw NotFoundException({ massage: "Expired otp "})
   }
   if (!await compareHash({ plaintext: otp, cipherText:hashOtp })) {
    throw ConflictException({massage:"Invalid Otp"})
    
   }
    return
}

export const resetForgotPasswordCode = async (inputs)=>{

    const { email ,otp , password } =inputs;

    await verifyForgotPasswordOtp({email , otp })
    const user = await findOneAndUpdate({
        model: UserModel,
        filter:{
                  email, 
            confirmEmail:{ $exists: false} ,
             provider:providerEnum.System
        },
        update: {
            password:await generateHash({ plaintext: password}),
            changeCredentialTime: new Date()
        }

    })
    if (!user.matchedCount) {
        throw NotFoundException({massage:"Account not Exist"}) 
    }
    const tokenKeys = await keys(baseRevokeTokenKey(user._id))
    const otpKeys = await keys(otpKey({ email, subject:EmailEnum.ForgotPassword}))
    await deleteKey([...tokenKeys ,...otpKeys])
    return
}


export const login = async (inputs , issuer)=>{

    const { email , password  } =inputs;

    const user= await findOne({
        model:UserModel,
        filter : {email , provider:providerEnum.System , confirmEmail:{ $exists:true }},
        Options:{
            // lean:true
        }
       
    });
    if (!user) {
        throw NotFoundException ({massage:'Invalid login '})
        
    }

    if (! await compareHash({plaintext:password , cipherText:user.password})) {

        throw NotFoundException ({massage:'Invalid login '})
    }
    
    return createLoginCredentials (user , issuer)
    

}


const verifyGoogleAccount = async (idToken) =>{
   const client = new OAuth2Client();

  const ticket = await client.verifyIdToken({
      idToken,
      audience: "660201735722-7esh7ph9vf6gq7nms8algbmaq2rai6l9.apps.googleusercontent.com",  // Specify the WEB_CLIENT_ID of the app that accesses the backend
      // Or, if multiple clients access the backend:
      //[WEB_CLIENT_ID_1, WEB_CLIENT_ID_2, WEB_CLIENT_ID_3]
  });
  const payload = ticket.getPayload();
  if (!payload?.email_verified) {
    throw BadRequestException({massage:"Fail to verify by google"})
    
  }
  return payload

}


export const signupWithGmail= async (idToken , issuer)=>{

    const payload = await verifyGoogleAccount(idToken)
    console.log(payload);
    const checkExist = await findOne({
        model:UserModel,
        filter:{email:payload.email}
    })
    if(checkExist){
    if (checkExist.provider != providerEnum.Google) {
        throw ConflictException({massage:"Invalid login provider"})
    }
      return {status:200 , credential:await loginWithGmail(idToken , issuer) } //loginWithGmail
 } 

    const user = await createOne({
        model:UserModel,
        data:{
            firstName:payload.given_name,
            lastName:payload.family_name,
            email:payload.email,
            profilePicture:payload.picture,
            confirmEmail: new Data(),
            provider: providerEnum.Google
        }
    })

    return { status:201 , credential: await createLoginCredentials( user,issuer) }
}

export const loginWithGmail= async (idToken , issuer)=>{

    const payload = await verifyGoogleAccount(idToken)
    console.log(payload);

    const user = await findOne({
        model:UserModel,
        filter:{email:payload.email, provider:providerEnum.Google}
    })
    if(!user){
      throw NotFoundException({massage:"Not registered account "})
      
    } 


    return  await createLoginCredentials( user,issuer) 
}
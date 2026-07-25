import * as validators from './auth.validation.js'
import {  successResponse } from '../../common/utils/index.js'
import { confirmEmail ,login, requestForgotPasswordOtp, resendConfirmEmail, resetForgotPasswordCode, signup, signupWithGmail, verifyForgotPasswordOtp} from './auth.service.js'
import {Router} from 'express'
import { validation } from '../../middleware/validation.middleware.js'
import rateLimit, { ipKeyGenerator } from 'express-rate-limit'
import geoip from 'geoip-lite'
import { redisClient } from '../../DB/redis.connection.db.js'
import { deleteKey } from '../../common/services/redis.service.js'

const router =Router()
const loginLimiter = rateLimit({
  windowMs: 2 * 60 * 1000,
  limit: async function(req){
  //  const { country_code} = await fromWhere(req.ip) || {}
  //  console.log({ country_code });
    
   console.log(geoip.lookup(req.ip));
   
   
   
    const {country} = geoip.lookup(req.ip)
    return country == "EG" ? 5:0
  },
  // statusCode:500,
  // message:"Too many trail",
  legacyHeaders:true,
  requestPropertyName:"ratelimit",
  standardHeaders:'draft-8',
  // skipFailedRequests:true ,
  skipSuccessfulRequests:true,
  handler:(req,res,next)=>{
    return res.status(429).json({message:"Too many request"})

  },
  keyGenerator:(req,res,next)=>{

    const ip = ipKeyGenerator(req.ip, 56)
     console.log(`${ip}-${req.path}`);
    
    return `${ip}-${req.path}`
  },
  store: {
    async incr(key, cb) { // get called by keyGenerator
      try {
        const count = await redisClient.incr(key);
        if (count === 1) await redisClient.expire(key, 120); // 2 min TTL
        cb(null, count);
      } catch (err) {
        cb(err);
      }
    },
 
    async decrement(key) {  // called by kipFailedRequests:true ,  skipSuccessfulRequests:true,
      if (await redisClient.exists(key)) {
         await redisClient.decr(key);
        
      }
    },
  }
})

router.post(
  "/login" ,
  loginLimiter,
  validation(validators.login),
  async(req,res,next)=>{

  const credentials = await login(req.body , `${req.protocol}://${req.host}`)
  await deleteKey(`${req.ip}-${req.path}`)
    return successResponse({res, data: {...credentials}})
        
    
})

router.post("/signup" ,
  validation(validators.signup),
  async(req,res,next)=>{
 
     const account = await signup(req.body)
     return successResponse({res , status:201, data: {account} })
    
  }
)

router.patch(
  "/confirm-email" ,
  validation(validators.confirmEmail),
  async(req,res,next)=>{
 
     await confirmEmail(req.body)
     return successResponse({res })
    
  }
)

router.patch(
  "/resend-confirm-email" ,
  validation(validators.resendConfirmEmail),
  async(req,res,next)=>{
 
     await resendConfirmEmail(req.body)
     return successResponse({res })
    
  }
)

router.post(
  "/request_forgot_password_code" ,
  validation(validators.resendConfirmEmail),
  async(req,res,next)=>{
 
     await requestForgotPasswordOtp(req.body)
     return successResponse({res })
    
  }
)

router.patch(
  "/verify_forgot_password_code" ,
  validation(validators.confirmEmail),
  async(req,res,next)=>{
 
     await verifyForgotPasswordOtp(req.body)
     return successResponse({res })
    
  }
)

router.patch(
  "/reset_forgot_password_code" ,
  validation(validators.resetForgotPasswordCode),
  async(req,res,next)=>{
 
     await resetForgotPasswordCode(req.body)
     return successResponse({res })
    
  }
)


router.post("/signup/gmail" ,async(req,res,next)=>{
  const [status , credential] = await signupWithGmail(req.body.idToken, `${req.protocol}://${req.host}` )
    return successResponse({res, status , data:{ ...credential }})
           
})



export default router
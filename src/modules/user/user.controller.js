import { TokenTypeEnum } from "../../common/enum/security.enum.js";
import { successResponse } from "../../common/utils/index.js";
import { fileFieldValidation ,localFileUpload } from "../../common/utils/multer/index.js";
import { authentication, authorization } from "../../middleware/authentication.middleware.js";
import { endPoint } from "./user.authorization.js";
import {logout, profile, profileCoverImage, profileImage, rotateToken, updatePassword} from "./user.service.js"
import { validation } from "../../middleware/validation.middleware.js";
import * as validators from './user.validation.js'
import { Router } from "express";
import { messageRouter } from "../message/index.js";
export const router = Router();

router.use("/:receiverId/message" , messageRouter)

router.post("/logout", authentication() , async(req,res,next)=>{
    const status = await logout(req.body, req.user, req.decoded)
    return successResponse({res ,status})
})

router.patch(
    "/password" ,
    authentication(),
    validation(validators.updatePassword),
    async(req,res,next)=>{
        const credentials = await updatePassword(req.body , req.user, `${req.protocol}://${req.host}`)
    return successResponse({ res , data: { ...credentials }})
})

router.patch(
    "/profile-image" ,
    authentication(),
    localFileUpload({
        customPath:'user/profile',
         validation: fileFieldValidation.image,
         maxSize:10
    }).single("attachment"),
    validation(validators.profileImage),
    async(req,res,next)=>{
        const account = await profileImage(req.file , req.user)
    return successResponse({ res , data: { account  }})
})

router.patch(
    "/profile-cover-image" ,
    authentication(),
    localFileUpload({
        customPath:'user/profile/cover',
         validation: fileFieldValidation.image,
         maxSize:5
    }).array("attachments", 5),
    validation(validators.profileCoverImage),
    async(req,res,next)=>{
        
        const account = await profileCoverImage(req.files , req.user)
    return successResponse({ res , data: { account  }})
})

router.get(
    "/" ,
    authentication(),
    // authorization(endPoint.profile),
     async(req,res,next)=>{
    const account = await profile(req.user)
    
    return successResponse({res , data:{account}})
    
})


router.post(
    "/rotate-token" ,
     authentication(TokenTypeEnum.REfresh)         ,
     async(req,res,next) =>{
    const credentials = await rotateToken(req.user,req.decoded, `${req.protocol}://${req.host}`)
    return successResponse({res , status:201 ,data:{ ...credentials }})
})

export default router

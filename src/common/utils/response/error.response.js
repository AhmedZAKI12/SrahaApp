
import multer from "multer";
import { NODE_ENV } from "../../../../config/config.js"



// fixed error structure
export const globalErrorHandling =(error,req,res,next) =>{
  let status=error.cause?.status ?? 500;
  const mood = NODE_ENV == "production";
  const defaultErrorMassage ="something went wrong Server error";
  const displayErrorMassage = error.massage || defaultErrorMassage;
  if (error instanceof multer.MulterError) {
    status =400
    
  }
 
  return res.status(status).json({
      status,
      errorMassage: mood ? status == 500 ? defaultErrorMassage : displayErrorMassage : displayErrorMassage ,
      extra: error?.cause?.extra || undefined ,
      stack: mood ? undefined: error.stack ,
    })

    
   
}

// general customized error method
// export const ErrorException =({massage="fail" ,status=400 ,extra=undefined})=>{
//    throw Error(massage , {cause:{status,extra}})
//  }

export const ErrorResponse =({massage="Error" ,status=400 ,extra=undefined})=>{
   throw new Error(massage , {cause:{status,extra}})
 }
//  error _templates

export const BadRequestException =({massage="BadRequestException"  ,extra=undefined})=>{
   throw ErrorResponse({ massage , status:400 ,extra })
 }

 export const ConflictException =({massage="fail" ,status=409 ,extra=undefined})=>{
   throw Error(massage , {cause:{status,extra}})
 }

 export const UnauthorizedException =({massage="fail" ,status=400 ,extra=undefined})=>{
   throw Error(massage , {cause:{status,extra}})
 }

 export const NotFoundException =({massage="fail" ,status=400 ,extra=undefined})=>{
   throw Error(massage , {cause:{status,extra}})
 }

 export const ForbiddenException =({massage="fail" ,status=400 ,extra=undefined})=>{
   throw Error(massage , {cause:{status,extra}})
 }

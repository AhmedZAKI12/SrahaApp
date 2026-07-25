import { TokenTypeEnum } from "../common/enum/index.js";
import { BadRequestException, decodeToken, ForbiddenException, UnauthorizedException } from "../common/utils/index.js";
import { login } from "../modules/auth/auth.service.js"


export const authentication = (tokenType=TokenTypeEnum.Access)=>{
    return async(req,res,next)=>{

    const[ schema, credentials ]= req.headers.authorization?.split(" ") || []
    console.log({authorization, schema, credentials });
    if (!schema || !credentials) {
        throw UnauthorizedException({massage:"missing authentication key or invalid approach"})
        
    }
    
    switch (schema) {
        case "Basic":
            const [email, password] = Buffer.from(credentials , 'base64')?.toString()?.split(":") || [];
            await login({email,password}, `${req.protocol}://${req.host}`)
            console.log(data);
            break;
             
        default:
            const {user , decoded } =  await decodeToken ({ token: credentials , tokenType})
            req.user = user;
            req.decoded = decoded;
            break;
    }
    next()
    }
}

export const authorization = (accessRoles=[])=>{
    return async(req,res,next)=>{
    if (!accessRoles.includes(req.user.role)) {
        throw ForbiddenException({massage:"Not authorized account"})
    }
   
     return next()
    }
}
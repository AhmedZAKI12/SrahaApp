import{ ORIGINS, PORT }from '../config/config.js'
import { globalErrorHandling } from './common/utils/index.js'
import { connectDB, connectRedis, redisClient } from './DB/index.js'
import { authRouter ,messageRouter,userRouter } from './modules/index.js'
import {resolve} from 'node:path'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import {ipKeyGenerator, rateLimit} from 'express-rate-limit'
import axios from "axios";
import geoip from 'geoip-lite'
  async function bootstrap() {
const app = express()

// convert buffer data
const fromWhere = async (ip) =>{

try {
  const response = await axios.get(`https://ipapi.co/${ip}/json`);
  console.log(response.data);
  return response.data
} catch (error) {
  console.error(error);
}
}

var corsOptions = {
  origin: function (origin, callback) {
   
    if (!ORIGINS.includes(origin)) {
      callback(new Error("Not authorized origin", { cause: { status: 403 } }), ORIGINS)
    }else{
      callback(null, ORIGINS)
    }
  }
}

const limiter = rateLimit({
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
  // skipSuccessfulRequests:true,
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
app.set("trust proxy" , true)
app.use(cors(),helmet(),limiter,express.json())
app.use("/uploads",express.static(resolve("../uploads")))

// DB
await connectDB()
await connectRedis()




// application routing
app.get('/', async (req, res) =>{
console.log( await fromWhere(req.ip));

  

res.send('Hello World!')})
app.use('/auth',authRouter)
app.use('/user',userRouter)
app.use('/message',messageRouter)


// invalid routing
app.use('{/*dummy}',(req,res) =>{
    return res.status(404).json({massager:"invalid app routing"})
})

// error handling
app.use(globalErrorHandling)

app.listen(PORT, () => console.log(`Example app listening on port ${PORT}❤`))    
}
export default bootstrap

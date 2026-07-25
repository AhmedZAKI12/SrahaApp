import mongoose from "mongoose";
import { GenderEnum, providerEnum, RoleEnum } from "../../common/enum/index.js";

const userSchema = new mongoose.Schema({
    firstName:{
        type:String,
        required:true,
        minLength: [ 2,`firstName cannot be less than char but you have entered a {VALUE}`],
        maxLength:25,
        trim:true,
       
    },
     lastName:{
        type:String,
        required:true,
        minLength: 2,
        maxLength:25,
        trim:true,
        
    },
   
    email:{
        type:String ,
        required:true ,
        unique:true
    },
    password: { type: String , required: function(){
        return this.provider == providerEnum.System
    }
},
    oldPassword:[String],
    phone:String,
    confirmEmail: Date,
    changeCredentialsTime: Date ,
    provide:{ type:Number ,enum:Object.values(providerEnum),default:providerEnum.System},
    gender:{ type:Number ,enum:Object.values(GenderEnum),default:GenderEnum.Male},
    profilePicture:String ,
    coverProfilePicture:[ String ],
    role:{
         type:Number ,
        enum:Object.values(RoleEnum),
        default:RoleEnum.User
    }

},{
 collection:  "Route_Users" ,
 strict:false,
 timestamps:true,
 strictQuery:true,
 optimisticConcurrency:true ,
 toJSON:{virtuals:true} ,
 toObject:{virtuals:true},
 
})

userSchema.virtual("username").set(function(value){
const [firstName ,lastName] =value.split(' ')  || []
this.set({firstName,lastName})
}).get(function(){
    return this.firstName+" "+this.lastName
})


export const UserModel =mongoose.Model.User || mongoose.model("User", userSchema);
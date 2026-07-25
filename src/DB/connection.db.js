import mongoose from "mongoose"
import { DB_URI } from "../../config/config.js"
import { UserModel } from "./models/user.model.js";




export const connectDB = async ()=>{
    try {
        const Result = await mongoose.connect(DB_URI );
    
        console.log(`DB connected successfully ❤`);
        await UserModel.syncIndexes()
        
    } catch (error) {
        console.log(`fail to connect DB ${error}`); 
    }
}


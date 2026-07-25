


export const fileFieldValidation = {
    image:['image/jpg','image/jpeg','image/png'],
    video:['video/mp4']

    
}

export const fileFilter = ( validation = [])=>{
    return function (req , file ,cb){
       console.log(file.mimetype);
       
        
        if (!validation.includes(file.mimetype)) {
            return cb(new Error("Invalid file format", {cause: {status:400}}),false)
            
        }
        return cb(null, true)
    }
}
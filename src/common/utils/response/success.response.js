export const successResponse = ({
    res ,
     massage= "Done",
      status=200 ,
      data=undefined
    }) =>{
    return  res.status(status).json ({status ,massage, Data:data} )
}
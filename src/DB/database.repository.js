

export const findOne = async ({
    model,
    filter={},
    select='',
    approach="mongoose" ,
    Options={}
}={})=>{
   
  const doc = model.findOne(filter).select(select)
  if (Options.populate) {
    doc.populate(Options.populate)
    
  }
  if (Options.lean) {
    model.findOne(filter).select(select).lean()
    
  }
    return await doc.exec()
}

export const create = async ({
    model,
    data=[{}],
    select='',
    Options={ validateBeforeSave: true }
}={})=>{
   
 return  await model.create(data , Options)
    
}


export const createOne = async ({
    model,
    data= {},
    Options={ validateBeforeSave: true }
}={})=>{
   
 const [doc] = await create({model , data:[data] , Options})
    return doc
}




export const findById = async ({ 
    id,
     options,
      select, model
     }) => {
  const doc =
   model.findById(id).select(select || "");
  if (options?.populate){
     doc.populate(options.populate);
  }
  if (options?.lean){
     doc.lean(options.lean);
  }
  return await doc.exec();
};

export const find = async ({ 
    filter,
     options,
      select,
       model 
    } = {}) => {
  const doc = model.find(filter || {}).select(select || "");
  if (options?.populate){
     doc.populate(options.populate);
  }
  if (options?.skip){
     doc.skip(options.skip);
  }
  if (options?.limit){
     doc.limit(options.limit);
  }
  if (options?.lean){
     doc.lean(options.lean);
    }
  return await doc.exec();
};

export const paginate = async ({ 
    filter = {},
     options = {},
      select, 
      page = "all",
       size = 5,
        model
 } = {}) => {
  let docsCount, pages;
  if (page !== "all") {
    page = Math.floor(page < 1 ? 1 : page);
    options.limit = Math.floor(size < 1 || !size ? 5 : size);
    options.skip = (page - 1) * options.limit;
    docsCount = await model.countDocuments(filter);
    pages = Math.ceil(docsCount / options.limit);
  }
  const result = await find({ model, filter, select, options });
  return { docsCount, limit: options.limit, pages, currentPage: page !== "all" ? page : undefined, result };
};

export const insertMany = async ({
     data,
      model 
    }) => {
  return await model.insertMany(data);
};

export const updateOne = async ({
    filter,
    update,
    options,
    model 
    } = {}) => {
  return await model.updateOne(filter || {}, { ...update, $inc: { __v: 1 } }, options);
};

export const findOneAndUpdate = async ({
     filter, 
     update, 
     options, 
     model
    } = {}) => {
  return await model.findOneAndUpdate(
    filter || {},
    { ...update, $inc: { __v: 1 } },
    { new: true, runValidators: true, ...options }
  );
};

export const findByIdAndUpdate = async ({
    id,
    update,
    options = { new: true },
    model
     }) => {
  return await model.findByIdAndUpdate(id, { ...update, $inc: { __v: 1 } }, options);
};

export const deleteOne = async ({ 
    filter,
     model
     }) => {
  return await model.deleteOne(filter || {});
};

export const deleteMany = async ({
     filter,
      model
     }) => {
  return await model.deleteMany(filter || {});
};

export const findOneAndDelete = async ({ 
    filter,
     model 
    } = {}) => {
  return await model.findOneAndDelete(filter || {});
};
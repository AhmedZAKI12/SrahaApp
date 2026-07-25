import joi from 'joi';
import { fileFieldValidation, generalValidationFields } from '../../common/utils/index.js';

export const getMessage ={
    params:joi.object().keys({
        messageId: generalValidationFields.id.required(),

    }).required(),
    
}

export const sendMessage ={
    params:joi.object().keys({
        receiverId: generalValidationFields.id.required(),

    }),
    body:joi.object().keys({
        content: joi.string().min(2).max(100000)
    }),
    files:joi.array().items(generalValidationFields.file(fileFieldValidation.image)).min(0).max(2)

    
}
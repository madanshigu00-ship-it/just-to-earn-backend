import mongoose, { Schema } from "mongoose";


const WithdrawSchema = new Schema({

  user:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"User",
    required:true
  },


  amount:{
    type:Number,
    required:true
  },


  method:{
    type:String,
    required:true,
    enum:[
      "esewa",
      "khalti",
      "bank"
    ]
  },


  account:{
    type:String,
    required:true
  },


  status:{
    type:String,
    enum:[
      "pending",
      "approved",
      "rejected",
      "paid"
    ],
    default:"pending"
  },
  paidAt:{
    type:Date
  }


},
{
  timestamps:true
});


export default mongoose.model(
  "Withdraw",
  WithdrawSchema
);
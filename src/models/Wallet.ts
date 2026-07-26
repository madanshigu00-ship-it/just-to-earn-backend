import { Schema, model, Document, Types } from "mongoose";


export interface IWallet extends Document {

  user: Types.ObjectId;

  balance: number;

  totalEarned: number;

  referralEarnings: number;

  pending: number;

  withdrawn: number;

  transactions: Array<{
    type: "earning" | "withdrawal" | "referral";
    amount: number;
    linkId?: Types.ObjectId;
    country?: string;
    timestamp: Date;
    status?: string;
    description?: string;
  }>;

  createdAt: Date;

  updatedAt: Date;
}



const walletSchema = new Schema<IWallet>(
{
  user:{
    type: Schema.Types.ObjectId,
    ref:"User",
    required:true,
    unique:true
  },


  balance:{
    type:Number,
    default:0
  },


  totalEarned:{
    type:Number,
    default:0
  },


  referralEarnings:{
    type:Number,
    default:0
  },


  pending:{
    type:Number,
    default:0
  },


  withdrawn:{
    type:Number,
    default:0
  },

  transactions:[{
    type:{
      type:String,
      enum:["earning","withdrawal","referral"],
      default:"earning"
    },
    amount:{ type:Number, default:0 },
    linkId:{ type: Schema.Types.ObjectId, ref:"Url" },
    country:{ type:String, default:"Unknown" },
    timestamp:{ type:Date, default:()=>new Date() },
    status:{ type:String, default:"completed" },
    description:{ type:String, default:"" }
  }]

},
{
  timestamps:true
}
);



export default model<IWallet>(
  "Wallet",
  walletSchema
);
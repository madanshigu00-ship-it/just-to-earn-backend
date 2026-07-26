import { Schema, model, Document, Types } from "mongoose";

export interface IAnalytics extends Document {

  _id: Types.ObjectId;

  urlId: Types.ObjectId;

  sessionId: string;

  visitorKey: string;

  ip: string;

  country?: string;

  city?: string;

  device: string;

  browser: string;

  os: string;

  referrer?: string;


  // Earning System
  views: number;

  earnings: number;

  cpm: number;

  referralEarnings: number;

  rewardClaimed: boolean;

  completionStatus: "pending" | "completed" | "expired";

  firstSeenAt?: Date;

  lastSeenAt?: Date;

  cooldownUntil?: Date;

  viewCount?: number;

  botDetected?: boolean;

  blocked?: boolean;

  claimedAt?: Date;

  completedAt?: Date;

  timestamp: Date;
}


const analyticsSchema = new Schema<IAnalytics>({

urlId:{
 type:Schema.Types.ObjectId,
 ref:"Url",
 required:true,
 index:true
},


sessionId:{
 type:String,
 required:true,
 index:true
},

visitorKey:{
 type:String,
 required:true,
 index:true
},

ip:{
 type:String,
 required:true
},


country:{
 type:String,
 default:"Unknown"
},


city:{
 type:String,
 default:"Unknown"
},


device:{
 type:String,
 default:"Unknown"
},


browser:{
 type:String,
 default:"Unknown"
},


os:{
 type:String,
 default:"Unknown"
},


referrer:{
 type:String,
 default:"Direct"
},



// Earnings

views:{
 type:Number,
 default:1
},


earnings:{
 type:Number,
 default:0
},


cpm:{
 type:Number,
 default:0
},


referralEarnings:{
 type:Number,
 default:0
},

rewardClaimed:{
 type:Boolean,
 default:false
},

completionStatus:{
 type:String,
 enum:["pending","completed","expired"],
 default:"pending"
},

firstSeenAt:{
 type:Date,
 default:()=>new Date()
},

lastSeenAt:{
 type:Date,
 default:()=>new Date()
},

cooldownUntil:{
 type:Date,
 default:()=>new Date()
},

viewCount:{
 type:Number,
 default:1
},

botDetected:{
 type:Boolean,
 default:false
},

blocked:{
 type:Boolean,
 default:false
},

claimedAt:{
 type:Date
},

completedAt:{
 type:Date
},

timestamp:{
 type:Date,
 default:()=>new Date(),
 index:true
}


});


export default model<IAnalytics>(
"Analytics",
analyticsSchema
);
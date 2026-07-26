import { Schema, model, Document } from "mongoose";


export interface ICountryRate extends Document {

  country: string;

  cpm: number;

  createdAt: Date;

  updatedAt: Date;
}


const countryRateSchema = new Schema<ICountryRate>(
{
  country:{
    type:String,
    required:true,
    unique:true,
    uppercase:true,
    trim:true
  },


  cpm:{
    type:Number,
    default:0
  }

},
{
  timestamps:true
}
);


export default model<ICountryRate>(
  "CountryRate",
  countryRateSchema
);
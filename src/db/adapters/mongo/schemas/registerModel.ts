import mongoose, { type Model, type Schema } from "mongoose";

export function registerModel<T>(
  name: string,
  schemaOf: () => Schema<T>,
): Model<T> {
  return mongoose.models[name]
    ? mongoose.model<T>(name)
    : mongoose.model<T>(name, schemaOf());
}

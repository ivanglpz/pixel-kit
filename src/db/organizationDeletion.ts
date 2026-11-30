import mongoose from "mongoose";
import { deleteProjectDocuments } from "./projectDocument";
import { Organization } from "./schemas/organizations";
import { Project } from "./schemas/projects";
import { deleteOrganizationVariables } from "./variables";

export async function deleteOrganizationWithProjects(organizationId: string) {
  const organization = await Organization.findById(organizationId);
  if (!organization) return null;

  const projectIds = await Project.find({
    organization: organization._id,
  }).distinct("_id");
  return mongoose.connection.transaction(async (session) => {
    await deleteProjectDocuments(projectIds, session);
    await Project.deleteMany({ organization: organization._id }, { session });
    await deleteOrganizationVariables(organization._id, session);
    return Organization.findByIdAndDelete(organizationId, { session });
  });
}

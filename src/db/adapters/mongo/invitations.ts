import { Types } from "mongoose";
import type {
  InvitationAnswer,
  InvitationRecord,
  InvitationStatus,
  NewInvitationRecord,
} from "@/db/ports/records";
import type { InvitationsRepository } from "@/db/ports/repositories";
import { OrganizationInvitation } from "./schemas/invitations";
import { firstCreated, sessionOptions, type MongoSession } from "./session";

interface StoredInvitation {
  readonly _id: Types.ObjectId;
  readonly organization: Types.ObjectId;
  readonly email: string;
  readonly role: string;
  readonly invitedBy: Types.ObjectId;
  readonly status: InvitationStatus;
  readonly expiresAt: Date;
}

function toInvitationRecord(row: StoredInvitation): InvitationRecord {
  return {
    id: row._id.toString(),
    organizationId: row.organization.toString(),
    email: row.email,
    role: row.role,
    invitedById: row.invitedBy.toString(),
    status: row.status,
    expiresAt: row.expiresAt,
  };
}

function createInvitation(session: MongoSession) {
  return async (input: NewInvitationRecord): Promise<InvitationRecord> => {
    const created = await OrganizationInvitation.create(
      [
        {
          organization: new Types.ObjectId(input.organizationId),
          email: input.email,
          role: input.role,
          invitedBy: new Types.ObjectId(input.invitedById),
          status: "pending",
          createdAt: input.createdAt,
          expiresAt: input.expiresAt,
        },
      ],
      sessionOptions(session),
    );
    return toInvitationRecord(firstCreated(created).toObject());
  };
}

function findById(session: MongoSession) {
  return async (id: string): Promise<InvitationRecord | null> => {
    const row = await OrganizationInvitation.findById(id)
      .session(session)
      .lean<StoredInvitation>();
    return row === null ? null : toInvitationRecord(row);
  };
}

function listPendingByOrganization(session: MongoSession) {
  return async (
    organizationId: string,
  ): Promise<readonly InvitationRecord[]> => {
    const rows = await OrganizationInvitation.find({
      organization: new Types.ObjectId(organizationId),
      status: "pending",
    })
      .sort({ createdAt: -1 })
      .session(session)
      .lean<StoredInvitation[]>();
    return rows.map(toInvitationRecord);
  };
}

function listPendingForEmail(session: MongoSession) {
  return async (
    email: string,
    now: Date,
  ): Promise<readonly InvitationRecord[]> => {
    const rows = await OrganizationInvitation.find({
      email,
      status: "pending",
      expiresAt: { $gt: now },
    })
      .sort({ createdAt: -1 })
      .session(session)
      .lean<StoredInvitation[]>();
    return rows.map(toInvitationRecord);
  };
}

function hasPending(session: MongoSession) {
  return async (
    organizationId: string,
    email: string,
    now: Date,
  ): Promise<boolean> => {
    const existing = await OrganizationInvitation.exists({
      organization: new Types.ObjectId(organizationId),
      email,
      status: "pending",
      expiresAt: { $gt: now },
    }).session(session);
    return existing !== null;
  };
}

function cancelExpired(session: MongoSession) {
  return async (
    organizationId: string,
    email: string,
    now: Date,
  ): Promise<void> => {
    await OrganizationInvitation.updateMany(
      {
        organization: new Types.ObjectId(organizationId),
        email,
        status: "pending",
        expiresAt: { $lte: now },
      },
      { $set: { status: "cancelled" } },
      sessionOptions(session),
    );
  };
}

function answerInvitation(session: MongoSession) {
  return async (id: string, status: InvitationAnswer): Promise<boolean> => {
    const result = await OrganizationInvitation.updateOne(
      { _id: new Types.ObjectId(id), status: "pending" },
      { $set: { status } },
      sessionOptions(session),
    );
    return result.modifiedCount > 0;
  };
}

export function createMongoInvitations(
  session: MongoSession,
): InvitationsRepository {
  return {
    create: createInvitation(session),
    findById: findById(session),
    listPendingByOrganization: listPendingByOrganization(session),
    listPendingForEmail: listPendingForEmail(session),
    hasPending: hasPending(session),
    cancelExpired: cancelExpired(session),
    answer: answerInvitation(session),
  };
}

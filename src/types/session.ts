import type { FrameId } from '../lib/frames';

export type RoomStatus = 'waiting_for_partner' | 'partner_joined' | 'partner_uploading' | 'completed' | 'closed';
export type RoomRole = 'owner' | 'partner' | 'pending';

export interface RoomData {
  roomId: string;
  role: RoomRole;
  status: RoomStatus;
  frameId?: FrameId;
  frameText?: Record<string, string>;
  ownerCompleted?: boolean;
  partnerJoined?: boolean;
  partnerCompleted?: boolean;
  joinRequested?: boolean;
  joinStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  inviteRevoked?: boolean;
  codeExpiresAt?: number | null;
  createdAt?: number;
  expiresAt: number;
  ownerCompletedAt?: number | null;
  partnerJoinedAt?: number | null;
  ownerPhotos?: string[];
  partnerPhotos?: string[] | null;
}

// The parts of Colibri's views (social.colibri.beta.*) that the forum reads.
// Field names follow the lexicons in @colibri-social/lexicons.

export interface ProfileView {
	did: string;
	handle: string;
	displayName: string;
	description?: string;
	avatar?: string;
	banner?: string;
	pronouns?: string;
	isBot: boolean;
}

export interface CommunityView {
	did: string;
	handle: string;
	name: string;
	description?: string;
	picture?: string;
	banner?: string;
	memberCount?: number;
}

export interface ChannelView {
	/** at:space/{community}/social.colibri.beta.channel.text/{key} */
	space: string;
	type: string;
	name: string;
	description?: string;
	category?: string;
	private?: boolean;
	viewer: { canRead: boolean; canPost: boolean };
}

export interface CategoryView {
	rkey: string;
	name: string;
	channels: ChannelView[];
	private?: boolean;
}

export interface ChannelSummary {
	channel: string;
	rkey: string;
	author: string;
	authorProfile?: ProfileView;
	text: string;
	createdAt: string;
}

export interface ThreadView {
	space: string;
	channel: string;
	community: string;
	name: string;
	createdBy: string;
	createdAt: string;
	lastActivityAt: string;
	messageCount: number;
	participants: string[];
	anchorMessage?: MessageView | DeletedMessageView;
	lastMessage?: ChannelSummary;
	private?: boolean;
	closedAt?: string;
	locked?: boolean;
	viewer?: { hasUnread?: boolean; following?: boolean; muted?: boolean };
}

export interface ReactionView {
	emoji: string;
	count: number;
	viewerReacted?: boolean;
}

export interface AttachmentView {
	url: string;
	previewUrl?: string;
	name?: string;
	mimeType: string;
	width?: number;
	height?: number;
	alt?: string;
	spoiler?: boolean;
}

export interface DeletedMessageView {
	uri: string;
	rkey: string;
	channel: string;
}

export interface MessageView extends DeletedMessageView {
	author: ProfileView;
	text: string;
	createdAt: string;
	updatedAt?: string;
	parent?: MessageView | DeletedMessageView;
	attachments: AttachmentView[];
	reactions: ReactionView[];
	labels: { val: string }[];
}

export const isMessage = (m: MessageView | DeletedMessageView | undefined): m is MessageView =>
	!!m && 'author' in m;

import type * as React from 'react';

type IconName = 'file' | 'globe' | 'search' | 'newSession' | 'edit' | 'plus' | 'mic' | 'send' | 'arrowDown' | 'chevronRight' | 'chevronDown' | 'chevronLeft' | 'close' | 'copy' | 'more' | 'panel' | 'lock' | 'users' | 'shield' | 'subagent' | 'pin' | 'folder' | 'archive' | 'trash' | 'info' | 'alert' | 'check' | 'settings' | 'forYou' | 'tasks' | 'download' | 'external' | 'stop';
type Status = 'idle' | 'running' | 'waiting' | 'ready' | 'error';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> { variant?: 'primary' | 'secondary' | 'ghost' | 'inline' | 'quiet'; icon?: IconName }
export declare function Button(props: ButtonProps): React.ReactElement;

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> { icon: IconName; label: string; variant?: 'canvas' | 'chrome'; pressed?: boolean }
export declare function IconButton(props: IconButtonProps): React.ReactElement;

export interface SessionStatusProps { status?: Status; label?: boolean | string; className?: string }
export declare function SessionStatus(props: SessionStatusProps): React.ReactElement;

export interface BadgeProps { tone?: 'pending' | 'chosen' | 'tag' | 'done' | 'stopped' | 'recommended' | 'approval'; children?: React.ReactNode }
export declare function Badge(props: BadgeProps): React.ReactElement;

export interface VisibilityPillProps { shared?: boolean; label?: string }
export declare function VisibilityPill(props: VisibilityPillProps): React.ReactElement;

export interface FileChipProps { name: string; meta?: string }
export declare function FileChip(props: FileChipProps): React.ReactElement;

export interface SourceChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> { label: string; meta?: string; icon?: 'file' | 'globe'; active?: boolean }
export declare function SourceChip(props: SourceChipProps): React.ReactElement;

export interface UserPromptProps { children: React.ReactNode; files?: { name: string; meta?: string }[]; stuck?: boolean }
export declare function UserPrompt(props: UserPromptProps): React.ReactElement;

export interface AssistantMessageProps { children: React.ReactNode; time?: string; onCopy?: () => void }
export declare function AssistantMessage(props: AssistantMessageProps): React.ReactElement;

export interface WorkedStep { label: string; detail?: React.ReactNode; duration?: string; status?: 'done' | 'error' | 'retry'; retried?: string }
export interface WorkedSource { label: string; meta?: string; icon?: 'file' | 'globe'; active?: boolean; onClick?: () => void }
export interface WorkedTraceProps { summary: string; steps?: WorkedStep[]; phases?: { title: string; duration?: string; steps: WorkedStep[] }[]; sources?: WorkedSource[]; retried?: string; open?: boolean }
export declare function WorkedTrace(props: WorkedTraceProps): React.ReactElement;

export interface StreamingTraceProps { steps?: { label: string; running?: boolean }[]; text?: string }
export declare function StreamingTrace(props: StreamingTraceProps): React.ReactElement;

export interface CopySurfaceProps { children: React.ReactNode; subject?: string; text?: string }
export declare function CopySurface(props: CopySurfaceProps): React.ReactElement;

export interface CodeCardProps { filename?: string; code?: string; children?: string }
export declare function CodeCard(props: CodeCardProps): React.ReactElement;

export interface CommandPartProps { command: string; exit?: number; duration?: string; output?: string; open?: boolean; title?: string }
export declare function CommandPart(props: CommandPartProps): React.ReactElement;

export interface ToolErrorProps { tool: string; tag?: string; children?: React.ReactNode; recovered?: boolean; onRetry?: () => void }
export declare function ToolError(props: ToolErrorProps): React.ReactElement;

export interface CompactionDividerProps { summary: string; children?: React.ReactNode; open?: boolean }
export declare function CompactionDivider(props: CompactionDividerProps): React.ReactElement;

export interface ChatTableProps { columns: React.ReactNode[]; rows: React.ReactNode[][]; strongFirst?: boolean }
export declare function ChatTable(props: ChatTableProps): React.ReactElement;

export interface ApprovalCardProps { title?: string; children?: React.ReactNode; params?: object | string; state?: 'pending' | 'once' | 'always' | 'denied'; alwaysLabel?: string; onAllow?: () => void; onAlwaysAllow?: () => void; onDeny?: () => void }
export declare function ApprovalCard(props: ApprovalCardProps): React.ReactElement;

export interface ClarifyOption { id: string; title: string; sub?: string; recommended?: boolean; other?: boolean }
export interface ClarifyCardProps { kicker?: string; question: string; options: ClarifyOption[]; value?: string; onConfirm?: (value: string) => void }
export declare function ClarifyCard(props: ClarifyCardProps): React.ReactElement;

export interface DiffCardProps { file: string; tool?: string; lines: { type?: 'ctx' | 'del' | 'add'; text: string }[]; status?: string; viewLabel?: string; onUndo?: () => void; onView?: () => void }
export declare function DiffCard(props: DiffCardProps): React.ReactElement;

export interface PlanCardProps { title: string; items: { text: string; tag?: string; done?: boolean; active?: boolean }[] }
export declare function PlanCard(props: PlanCardProps): React.ReactElement;

export interface SubagentCardProps { name: string; summary?: string; status?: 'done' | 'running' | 'stopped'; findings?: React.ReactNode[]; children?: React.ReactNode; open?: boolean }
export declare function SubagentCard(props: SubagentCardProps): React.ReactElement;

export interface ArtifactCardProps { name: string; meta?: string; action?: string; opened?: boolean; onOpen?: () => void }
export declare function ArtifactCard(props: ArtifactCardProps): React.ReactElement;

export interface FileOutputCardProps { ext: string; name: string; meta?: string; onOpen?: () => void; onDownload?: () => void }
export declare function FileOutputCard(props: FileOutputCardProps): React.ReactElement;

export interface MediaCardProps { children: React.ReactNode; name: string; meta?: string; action?: string; onOpen?: () => void }
export declare function MediaCard(props: MediaCardProps): React.ReactElement;

export interface McpChipProps { name: string; state?: 'connected' | 'off' | 'disconnected' | 'connecting'; icon?: React.ReactNode; popOpen?: boolean; onToggle?: () => void; onConnect?: () => void }
export declare function McpChip(props: McpChipProps): React.ReactElement;

export interface ComposerProps { placeholder?: string; value?: string; model?: string; effort?: string; mcps?: McpChipProps[]; running?: boolean; tray?: React.ReactNode; onSend?: (text: string) => void; onStop?: () => void }
export declare function Composer(props: ComposerProps): React.ReactElement;

export interface ModelPickerProps { model?: string; steps?: { label: string; desc: string }[]; value?: number; axisStart?: string; axisEnd?: string; onChange?: (index: number, step: { label: string; desc: string }) => void; onOpenModels?: () => void }
export declare function ModelPicker(props: ModelPickerProps): React.ReactElement;

export interface QueueTrayProps { queue?: { text: string; onSendNow?: () => void }[]; steps?: { label: string; status: 'done' | 'running' | 'pending' }[]; subagents?: { name: string; meta?: string; status: 'done' | 'running' | 'stopped' }[]; tab?: 'queue' | 'steps' | 'subagents'; collapsed?: boolean }
export declare function QueueTray(props: QueueTrayProps): React.ReactElement;

export interface WindowTabProps { label: string; status?: Status; selected?: boolean; style?: React.CSSProperties; onSelect?: () => void; onClose?: () => void }
export declare function WindowTab(props: WindowTabProps): React.ReactElement;

export interface PanelTabProps { label: string; icon?: 'file' | 'globe'; selected?: boolean; title?: string; onSelect?: () => void; onClose?: () => void }
export declare function PanelTab(props: PanelTabProps): React.ReactElement;

export interface SidebarItemProps { label: string; icon?: IconName; status?: Status; active?: boolean; onClick?: () => void }
export declare function SidebarItem(props: SidebarItemProps): React.ReactElement;

export type MenuItem = 'separator' | { label: string; icon?: IconName; danger?: boolean; submenu?: boolean; checked?: boolean; onClick?: () => void };
export interface MenuProps { items: MenuItem[] }
export declare function Menu(props: MenuProps): React.ReactElement;

export interface SessionInfoProps { rows: { label: string; value: string; muted?: boolean }[]; projects?: string[]; project?: string; onClose?: () => void }
export declare function SessionInfo(props: SessionInfoProps): React.ReactElement;

export interface ToastProps { children: React.ReactNode }
export declare function Toast(props: ToastProps): React.ReactElement;

export interface JumpToLatestProps { label?: string; onClick?: () => void }
export declare function JumpToLatest(props: JumpToLatestProps): React.ReactElement;

export interface EmptySessionProps { kicker?: string; title: string; text?: string; starters?: { title: string; text?: string; onClick?: () => void }[] }
export declare function EmptySession(props: EmptySessionProps): React.ReactElement;

export interface PanelMarkdownProps { meta?: string; children: React.ReactNode }
export declare function PanelMarkdown(props: PanelMarkdownProps): React.ReactElement;

declare global { interface Window { BonzaiWork: { Button: typeof Button; IconButton: typeof IconButton; SessionStatus: typeof SessionStatus; Badge: typeof Badge; VisibilityPill: typeof VisibilityPill; FileChip: typeof FileChip; SourceChip: typeof SourceChip; UserPrompt: typeof UserPrompt; AssistantMessage: typeof AssistantMessage; WorkedTrace: typeof WorkedTrace; StreamingTrace: typeof StreamingTrace; CopySurface: typeof CopySurface; CodeCard: typeof CodeCard; CommandPart: typeof CommandPart; ToolError: typeof ToolError; CompactionDivider: typeof CompactionDivider; ChatTable: typeof ChatTable; ApprovalCard: typeof ApprovalCard; ClarifyCard: typeof ClarifyCard; DiffCard: typeof DiffCard; PlanCard: typeof PlanCard; SubagentCard: typeof SubagentCard; ArtifactCard: typeof ArtifactCard; FileOutputCard: typeof FileOutputCard; MediaCard: typeof MediaCard; Composer: typeof Composer; McpChip: typeof McpChip; ModelPicker: typeof ModelPicker; QueueTray: typeof QueueTray; WindowTab: typeof WindowTab; PanelTab: typeof PanelTab; SidebarItem: typeof SidebarItem; Menu: typeof Menu; SessionInfo: typeof SessionInfo; Toast: typeof Toast; JumpToLatest: typeof JumpToLatest; EmptySession: typeof EmptySession; PanelMarkdown: typeof PanelMarkdown; icons: IconName[] } } }

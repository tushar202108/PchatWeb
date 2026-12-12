import {
    AudioMutedOutlined,
    AudioOutlined,
    UserOutlined,
} from "@ant-design/icons";
import { Avatar, Typography } from "antd";

const { Text } = Typography;

export interface Participant {
    id: string;
    name: string;
    role: string;
    // email: string;
    isMe: boolean;
    avatar?: string;
}

export function ParticipantTile({
    participant,
    inCall,
    muted = false,
}: {
    participant: Participant;
    inCall: boolean;
    muted?: boolean;
}) {
    return (
        <div
            className={`group-participant-tile ${inCall ? "in-call" : ""} ${
                muted ? "is-muted" : ""
            }`}
        >
            <div className="group-participant-avatar">
                <Avatar
                    size={inCall ? 66 : 48}
                    src={participant.avatar || undefined}
                    icon={<UserOutlined />}
                />
            </div>

            <div className="group-participant-details">
                <Text strong ellipsis>
                    {participant.name}
                </Text>

                <Text type="secondary">
                    {participant.isMe ? "You" : participant.role}
                </Text>
            </div>

            {inCall && (
                <div
                    className={`group-participant-mic ${
                        muted ? "muted" : "unmuted"
                    }`}
                    title={muted ? "Muted" : "Microphone on"}
                >
                    {muted ? <AudioMutedOutlined /> : <AudioOutlined />}
                </div>
            )}
        </div>
    );
}
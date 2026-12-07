import {
  BellIcon,
  BookmarkIcon,
  InfoIcon,
  MessagesIcon,
  PapersIcon,
  StarIcon,
} from "./Icons";

function NotificationTypeIcon({ type, tone = "navy", size = 16 }) {
  let IconComponent = BellIcon;
  if (type === "new_message" || type === "admin_reply") {
    IconComponent = MessagesIcon;
  } else if (
    type === "paper_approved" ||
    type === "paper_submitted" ||
    type === "new_paper" ||
    type === "related_research"
  ) {
    IconComponent = PapersIcon;
  } else if (type === "paper_declined") {
    IconComponent = InfoIcon;
  } else if (type === "new_bookmark") {
    IconComponent = BookmarkIcon;
  } else if (type === "colloquium_assigned") {
    IconComponent = StarIcon;
  }

  return (
    <span className={`notif-type-avatar tone-${tone}`} aria-hidden="true">
      <IconComponent size={size} />
    </span>
  );
}

export default NotificationTypeIcon;

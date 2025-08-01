import { useCallback } from "react";
import { Box, Paper } from "@mui/material";
import { prettifySeconds } from "@fantohm/shared-web3";
import { useSelector } from "react-redux";
import { RootState } from "../../../store";
import { Notification, NotificationStatus } from "../../../types/backend-types";
import {
  useCreateCollectionNotificationMutation,
  useUpdateCollectionNotificationMutation,
  useUpdateUserNotificationMutation,
} from "../../../api/backend-api";
import NotificationMessage from "../../../components/notification-message/notification-message";

export type NotificationEntryProps = {
  notification: Notification;
};

export const NotificationEntry = ({
  notification,
}: NotificationEntryProps): JSX.Element => {
  const { user } = useSelector((state: RootState) => state.backend);
  const [updateNotification] = useUpdateUserNotificationMutation();
  const [createCollectionNotification] = useCreateCollectionNotificationMutation();
  const [updateCollectionNotification] = useUpdateCollectionNotificationMutation();

  const handleRecordClick = useCallback(() => {
    if (notification.coffer) {
      if (notification.id) {
        updateCollectionNotification({
          id: notification.id,
          status: notification?.status !== NotificationStatus.Read,
        });
      } else {
        createCollectionNotification({
          user,
          coffer: notification.coffer,
          subContextId: notification.coffer.term.id,
        });
      }
    } else {
      updateNotification({
        ...notification,
        status:
          notification.status === NotificationStatus.Read
            ? NotificationStatus.Unread
            : NotificationStatus.Read,
      });
    }
  }, [notification]);

  return (
    <Paper sx={{ my: "1em", width: "100%", cursor: "pointer" }}>
      <Box className="flex fr">
        <NotificationMessage notification={notification} />
        <Box
          sx={{
            display: "flex",
            width: "200px",
            justifyContent: "space-around",
            alignItems: "center",
            ml: "10px",
            mr: "10px",
            color: "#8991A2",
          }}
          onClick={handleRecordClick}
        >
          {notification.status === NotificationStatus.Read ? (
            `Mark as unread`
          ) : (
            <>
              <Box
                sx={{
                  width: "15px",
                  height: "15px",
                  background: "#374fff",
                  borderRadius: "50%",
                }}
              />
              Mark as read
            </>
          )}
        </Box>
        <Box
          sx={{
            display: "flex",
            color: "#8991A2",
            ml: "auto",
            width: "200px",
            alignItems: "center",
          }}
        >
          {prettifySeconds(Math.floor(Date.now() - notification.notifyTime) / 1000)} ago
        </Box>
      </Box>
    </Paper>
  );
};

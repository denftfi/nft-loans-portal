import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import {
  Badge,
  Box,
  Button,
  CircularProgress,
  IconButton,
  Menu,
  MenuItem,
  Paper,
} from "@mui/material";
import { Link } from "react-router-dom";
import { MouseEvent, useState } from "react";
import { useSelector } from "react-redux";
import { useWeb3Context } from "@fantohm/shared-web3";
import {
  useGetUserNotificationsQuery,
  useReadAllNotificationsMutation,
} from "../../../api/backend-api";
import { RootState } from "../../../store";
import { Notification } from "../../../types/backend-types";
import arrowUpRight from "../../../../assets/icons/arrow-right-up.svg";
import arrowUpRightWhite from "../../../../assets/images/arrow-top-right-white.png";
import NotificationMessage from "../../notification-message/notification-message";
import styles from "./header.module.scss";

export const NotificationMenu = (): JSX.Element => {
  // menu controls
  const themeType = useSelector((state: RootState) => state.theme.mode);
  const [readAllNotifications] = useReadAllNotificationsMutation();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [isPending, setIsPending] = useState(false);
  const open = Boolean(anchorEl);
  const { address } = useWeb3Context();

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };
  const handleClose = () => {
    setAnchorEl(null);
  };
  // user data
  const { authSignature } = useSelector((state: RootState) => state.backend);
  const { data: notificationsData } = useGetUserNotificationsQuery(
    { address, take: 10 },
    { skip: !address || !authSignature }
  );

  const handleMarkAsRead = async () => {
    setIsPending(true);
    readAllNotifications({});
    setIsPending(false);
  };

  if (!notificationsData)
    return (
      <Box sx={{ mr: "20px" }} className="flex fr fj-c ai-c">
        <CircularProgress />
      </Box>
    );

  if (!authSignature) {
    return <div></div>;
  }

  return (
    <>
      <IconButton
        onClick={handleClick}
        sx={{
          background: "#FFF",
          mr: "10px",
          padding: "12px",
          border: "1px solid #8080801f",
        }}
        className={styles["notificationIcon"]}
      >
        <Badge
          overlap="circular"
          anchorOrigin={{ vertical: "top", horizontal: "right" }}
          color="error"
          badgeContent={notificationsData.count}
        >
          <NotificationsNoneOutlinedIcon sx={{ fontSize: "32px", color: "#000" }} />
        </Badge>
      </IconButton>

      <Menu
        id="user-menu"
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        MenuListProps={{
          "aria-labelledby": "user-menu-button",
          sx: {
            "& .MuiMenuItem-root": {
              whiteSpace: "normal",
            },
          },
        }}
        PaperProps={{
          style: {
            padding: "0em 1.5em 0.5em 1.5em",
            margin: "1em 0 0 0",
            borderRadius: "24px",
          },
        }}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
        disableScrollLock={true}
      >
        <Box className="flex fr fj-sb" sx={{ mt: "1em" }}>
          <span>Notifications</span>
          <Link
            to={"/my-account/activity"}
            style={{ color: "#8991A2" }}
            onClick={handleClose}
          >
            view all{" "}
            <img
              src={themeType === "light" ? arrowUpRight : arrowUpRightWhite}
              alt="arrow pointing up and to the right"
              style={{ height: "10px", width: "10px", opacity: "70%" }}
            />
          </Link>
        </Box>
        {notificationsData.data.length > 0 && (
          <Box>
            {notificationsData.data.map((x: Notification, i: number) => (
              <MenuItem key={`not-men-${i}`} sx={{ maxWidth: "400px" }}>
                <Paper className="w100" sx={{ padding: "1em" }}>
                  <Box className="flex fr ai-c w100">
                    <NotificationMessage notification={x} short isMenu />
                  </Box>
                </Paper>
              </MenuItem>
            ))}
            {isPending ? (
              <Button variant="contained" disabled>
                <CircularProgress size={"1.75em"} />
              </Button>
            ) : (
              <Box
                className="flex fr fj-c ai-c"
                sx={{ mt: "1em", fontSize: "0.9rem" }}
                style={{ cursor: "pointer" }}
                onClick={handleMarkAsRead}
              >
                <span>Mark all as read</span>
              </Box>
            )}
            <Box className="flex fr fj-c" sx={{ mt: "1em" }}>
              <span style={{ color: "#8991A2" }}>End of recent activity</span>
            </Box>
          </Box>
        )}
        {notificationsData.count === 0 && (
          <Box
            className="flex fr fj-c ai-c"
            style={{
              width: "250px",
              height: "300px",
              flexDirection: "column",
              margin: "0px 50px",
              textAlign: "center",
            }}
          >
            <span style={{ fontSize: "1.4rem" }}>No new notifications</span>
            <span style={{ color: "#8991A2", fontSize: "0.9rem" }}>
              Your recent offers, listings and activity will show up here.
            </span>
          </Box>
        )}
      </Menu>
    </>
  );
};

export default NotificationMenu;

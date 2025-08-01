/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { useState } from "react";
import { Box, CircularProgress, Container } from "@mui/material";
import { useImpersonateAccount, useWeb3Context } from "@fantohm/shared-web3";
import { useGetUserNotificationsQuery } from "../../../api/backend-api";
import PageButtons from "../../../components/page-buttons/page-buttons";
import { Notification } from "../../../types/backend-types";
import { NotificationEntry } from "./notification-entry";
import "./my-account-activity.module.scss";

const PER_PAGE = 5;

export const MyAccountActivity = (): JSX.Element => {
  const { impersonateAddress, isImpersonating } = useImpersonateAccount();
  const { address } = useWeb3Context();
  const userAddress = isImpersonating ? impersonateAddress : address;
  const [unreadPage, setUnreadPage] = useState(0);
  const [readPage, setReadPage] = useState(0);

  const { data: unreadNotificationsData } = useGetUserNotificationsQuery({
    address: userAddress,
    skip: unreadPage * PER_PAGE,
    take: PER_PAGE,
  });

  const { data: readNotificationsData } = useGetUserNotificationsQuery({
    address: userAddress,
    isRead: true,
    skip: readPage * PER_PAGE,
    take: PER_PAGE,
  });

  return (
    <Container sx={{ mt: "50px" }} maxWidth="lg">
      {!unreadNotificationsData || !readNotificationsData ? (
        <Box className="flex fr fj-c ai-c">
          <CircularProgress />
        </Box>
      ) : (
        <Box className="flex fc ai-fs">
          <h2>Unread Notifications ({unreadNotificationsData.count})</h2>
          {unreadNotificationsData.data.length > 0 && (
            <>
              {unreadNotificationsData.data.map((x: Notification, index: number) => (
                <NotificationEntry
                  notification={x}
                  key={`unread-notification-${index}`}
                />
              ))}
              <PageButtons
                sx={{ px: "2rem", my: "0.5rem" }}
                page={unreadPage}
                count={Math.ceil(unreadNotificationsData.count / PER_PAGE)}
                goTo={(p) => setUnreadPage(p)}
              />
            </>
          )}
          <h2>Past Notifications ({readNotificationsData.count})</h2>
          {readNotificationsData.data.length > 0 && (
            <>
              {readNotificationsData.data.map((x: Notification, index: number) => (
                <NotificationEntry notification={x} key={`read-notification-${index}`} />
              ))}
              <PageButtons
                sx={{ px: "2rem", my: "0.5rem" }}
                page={readPage}
                count={Math.ceil(readNotificationsData.count / PER_PAGE)}
                goTo={(p) => setReadPage(p)}
              />
            </>
          )}
        </Box>
      )}
    </Container>
  );
};

export default MyAccountActivity;

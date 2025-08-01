import { Box, Typography, Avatar, Tooltip } from "@mui/material";
import InfoIcon from "@mui/icons-material/InfoOutlined";
import { useMediaQuery } from "@material-ui/core";
import { addressEllipsis } from "@fantohm/shared-helpers";
import AvatarPlaceholder from "../../../assets/images/profile-placeholder.png";
import { isDev } from "@fantohm/shared-web3";

export const ReferralList = ({
  data,
}: {
  data: {
    user: string;
    affiliate: string;
  }[];
}): JSX.Element => {
  const isDesktop = useMediaQuery("(min-width:767px)");

  const openLink = (address: string) => {
    window.open(
      `https://${isDev ? "goerli." : ""}etherscan.io/address/${address}`,
      "_blank"
    );
  };

  return (
    <Box>
      <Box display={"flex"} flexDirection={"row"} alignItems="center">
        <Typography variant="subtitle2" component="span">
          Accounts you've referred
        </Typography>
        <Box ml={1} display={"flex"}>
          <Tooltip title="Wallet addresses of users that have clicked your link and started using Liqd.">
            <InfoIcon />
          </Tooltip>
        </Box>
      </Box>
      <Box mt={2} sx={{ display: "flex" }}>
        {data && data.length > 0 ? (
          <Box>
            {data.map((item, index) => (
              <Box key={`referred-accounts-${index}`} onClick={() => openLink(item.user)}>
                {
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gridGap: "10px",
                      cursor: "pointer",
                    }}
                  >
                    <Box sx={{ display: "block" }}>
                      <Avatar
                        sx={{ mr: { sm: "0" }, borderRadius: "2rem" }}
                        src={AvatarPlaceholder}
                      ></Avatar>
                    </Box>
                    <Typography variant="caption" component="span">
                      {isDesktop ? item.user : addressEllipsis(item.user)}
                    </Typography>
                  </Box>
                }
              </Box>
            ))}
          </Box>
        ) : (
          <Typography style={{ margin: "auto" }} variant="caption" component="span">
            You haven’t referred anyone yet
          </Typography>
        )}
      </Box>
    </Box>
  );
};

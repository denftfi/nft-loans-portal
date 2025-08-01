import { Avatar, Box, SxProps, Theme, Typography } from "@mui/material";
import style from "./asset-owner-tag.module.scss";
import tmpAvatar from "../../../assets/images/profile-placeholder.png";
import { Asset, Person } from "../../types/backend-types";
import { useMemo } from "react";
import { useSelector } from "react-redux";
import { RootState } from "../../store";
import { addressEllipsis } from "@fantohm/shared-helpers";

export interface AssetOwnerTagProps {
  asset: Asset;
  owner?: Person;
  sx?: SxProps<Theme>;
}

export const AssetOwnerTag = ({ asset, owner, sx }: AssetOwnerTagProps): JSX.Element => {
  const user = useSelector((state: RootState) => state.backend.user);

  const ownerName = useMemo(() => {
    const person = owner || asset.owner;
    if (!person) return;
    if (person && person.address.toLowerCase() === user.address?.toLowerCase()) {
      return "You";
    }
    if (person && person.name) {
      return person.name;
    }
    return addressEllipsis(person.address);
  }, [asset.owner, owner, user]);

  return (
    <Box className={style["aotContainer"]} sx={sx}>
      <Avatar
        src={tmpAvatar}
        sx={{ width: "60px", height: "60px", marginRight: "15px", borderRadius: "100%" }}
      />
      <Box />
      <Box className={style["aotOwnerTitle"]}>
        <Typography
          className={style["label"]}
          sx={{ color: "#8991A2;", fontSize: "0.875rem" }}
        >
          Owner
        </Typography>
        <Typography className={style["name"]} sx={{ fontSize: "1rem" }}>
          {ownerName}
        </Typography>
      </Box>
    </Box>
  );
};

export default AssetOwnerTag;

import { useMediaQuery } from "@material-ui/core";
import { Box, SxProps, Theme } from "@mui/material";
import { useSelector } from "react-redux";

import { RootState } from "../../../store";
import { Asset, CollectibleMediaType } from "../../../types/backend-types";
import previewNotAvailableLight from "../../../../assets/images/preview-not-available-light.png";
import previewNotAvailableDark from "../../../../assets/images/preview-not-available-dark.png";
import style from "./preview-image.module.scss";

export interface PreviewImageProps {
  inRow?: boolean;
  asset: Asset;
  metaDataResponse: Asset | undefined;
  sx?: SxProps<Theme>;
}

export const PreviewImage = (props: PreviewImageProps): JSX.Element => {
  const themeType = useSelector((state: RootState) => state.theme.mode);
  const isTablet = useMediaQuery("(min-width:576px)");
  const asset =
    props.metaDataResponse !== undefined ? props.metaDataResponse : props.asset;

  const previewNotAvailable =
    themeType === "dark" ? previewNotAvailableDark : previewNotAvailableLight;

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "end",
        height: props.inRow ? "100px" : isTablet ? "300px" : "130px",
        width: props.inRow ? "100px" : "300px",
        borderRadius: isTablet ? "28px" : "14px",
        overflow: "hidden",
        m: props.inRow ? "15px" : "0",
        ...props.sx,
      }}
      className={style["imgContainer"]}
    >
      {asset.mediaType === CollectibleMediaType.Video && asset.videoUrl && (
        <video preload="none" controls>
          <source src={asset.videoUrl} />
        </video>
      )}
      {asset.mediaType === CollectibleMediaType.Gif && asset.gifUrl && (
        <img
          className={style["assetImg"]}
          src={asset.gifUrl || previewNotAvailable}
          onError={({ currentTarget }) => {
            currentTarget.onerror = null;
            currentTarget.src = previewNotAvailable;
          }}
          alt={props.asset?.name || ""}
          style={{
            height: "100%",
            width: "100%",
            objectFit: "cover",
            objectPosition: "center",
          }}
        />
      )}
      {asset.mediaType === CollectibleMediaType.ThreeD && asset.threeDUrl && (
        <img
          className={style["assetImg"]}
          src={asset.fileUrl || previewNotAvailable}
          onError={({ currentTarget }) => {
            currentTarget.onerror = null;
            currentTarget.src = previewNotAvailable;
          }}
          alt={props.asset?.name || ""}
          style={{
            height: "100%",
            width: "100%",
            objectFit: "cover",
            objectPosition: "center",
          }}
        />
      )}
      {asset.mediaType === CollectibleMediaType.Image &&
        ((asset?.imageUrl || "").startsWith("<svg") ? (
          <Box
            sx={{ width: "100%" }}
            dangerouslySetInnerHTML={{
              __html: asset.imageUrl || previewNotAvailable,
            }}
            onError={({ currentTarget }) => {
              currentTarget.onerror = null;
              currentTarget.innerHTML = previewNotAvailable;
            }}
          />
        ) : (
          <img
            className={style["assetImg"]}
            src={asset.imageUrl || previewNotAvailable}
            onError={({ currentTarget }) => {
              currentTarget.onerror = null;
              currentTarget.src = previewNotAvailable;
            }}
            alt={props.asset?.name || ""}
            style={{
              height: "100%",
              width: "100%",
              objectFit: "cover",
              objectPosition: "center",
            }}
          />
        ))}
      {asset.mediaType === CollectibleMediaType.Audio && asset.videoUrl && (
        <Box sx={{ width: "100%" }}>
          <img
            src={asset?.fileUrl || previewNotAvailable}
            onError={({ currentTarget }) => {
              currentTarget.onerror = null;
              currentTarget.src = previewNotAvailable;
            }}
            alt={asset.name || "unknown"}
          />
          <audio
            preload="none"
            controls
            src={asset.videoUrl}
            className={style["audio"]}
          />
        </Box>
      )}
      {asset.mediaType === CollectibleMediaType.Html && asset.videoUrl && (
        <iframe
          title={asset?.name || ""}
          src={asset.videoUrl}
          className={style["iframe"]}
        />
      )}
    </Box>
  );
};

export default PreviewImage;

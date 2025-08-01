/* eslint-disable @typescript-eslint/no-non-null-assertion */

import { Box, SxProps, Theme, Typography } from "@mui/material";
import { EastOutlined, WestOutlined } from "@mui/icons-material";
import style from "./page-buttons.module.scss";
import { useMemo } from "react";

export type PageButtonsProps = {
  sx?: SxProps<Theme>;
  page: number;
  count: number;
  goTo: (p: number) => void;
};

export const PageButtons = ({ sx, page, count, goTo }: PageButtonsProps): JSX.Element => {
  const pageNumbers = useMemo(() => {
    const data = [];
    if (count < 6) for (let i = 0; i < count; i++) data.push(i);
    else {
      data.push(0, 1, count - 2, count - 1);
      for (let i = 0; i < 3; i++) {
        if (!data.includes(page - 1 + i) && page - 1 + i > 0 && page - 1 + i < count)
          data.push(page - 1 + i);
      }
      data.sort((a, b) => a - b);
      let i = 0;
      while (++i < data.length) {
        if (data[i] > data[i - 1] + 1) data.splice(i++, 0, -1);
      }
    }
    return data;
  }, [page, count]);

  return (
    <Box className="flex fr ai-c fj-sb" sx={sx}>
      <Box
        className={`flex fr ai-c ${page === 0 ? style["disabled"] : ""}`}
        sx={{ cursor: page > 0 ? "pointer" : "not-allowed" }}
        onClick={() => {
          if (page > 0) goTo(page - 1);
        }}
      >
        <WestOutlined />
        &nbsp;
        <Typography>Previous</Typography>
      </Box>
      <Box className="flex fr ai-c">
        {pageNumbers.map((pageNo, index) => (
          <Typography
            key={index}
            className={page === pageNo ? style["active"] : ""}
            sx={{ p: "5px", mx: "2px", cursor: "pointer" }}
            onClick={() => {
              if (pageNo >= 0) goTo(pageNo);
            }}
          >
            {pageNo < 0 ? "..." : pageNo + 1}
          </Typography>
        ))}
      </Box>
      <Box
        className={`flex fr ai-c ${page === count - 1 ? style["disabled"] : ""}`}
        sx={{ cursor: page < count - 1 ? "pointer" : "not-allowed" }}
        onClick={() => {
          if (page < count - 1) goTo(page + 1);
        }}
      >
        <Typography>Next</Typography>
        &nbsp;
        <EastOutlined />
      </Box>
    </Box>
  );
};

export default PageButtons;

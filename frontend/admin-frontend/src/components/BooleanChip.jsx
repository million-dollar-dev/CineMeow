import React from 'react';
import { Box, Tooltip } from "@mui/material";
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import DoneOutlinedIcon from '@mui/icons-material/DoneOutlined';

const BooleanChip = (value) => {
    const rawValue =
        value && typeof value === "object" && "value" in value ? value.value : value;
    const isTrue = Boolean(rawValue);

    const iconStyle = {
        fontSize: 18,
        color: isTrue ? "#1e7b4f" : "#c4242a",
    };

    const bgColor = isTrue ? "#dcfae5" : "#ffedea";
    const hoverBg = isTrue ? "#c6f6d5" : "#ffd9d2";

    return (
        <Tooltip title={isTrue ? "Có" : "Không"} arrow>
            <Box
                sx={{
                    width: 28,
                    height: 28,
                    borderRadius: "6px",
                    backgroundColor: bgColor,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "background-color 150ms ease",
                    "&:hover": {
                        backgroundColor: hoverBg,
                    },
                }}
            >
                {isTrue ? (
                    <DoneOutlinedIcon sx={iconStyle} />
                ) : (
                    <CloseOutlinedIcon sx={iconStyle} />
                )}
            </Box>
        </Tooltip>
    );
};

export default BooleanChip;
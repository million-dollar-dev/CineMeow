import { createTheme } from "@mui/material";

const theme = {
    typography: {
        fontFamily: "'IBM Plex Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    },
    palette: {
        primary: {
            main: "#1d5fbf",
            light: "#eef4fc",
            dark: "#174ca0",
            contrastText: "#ffffff",
        },
        secondary: {
            main: "#0e7490",
        },
        success: {
            main: "#1e7b4f",
        },
        warning: {
            main: "#92400e",
        },
        error: {
            main: "#c4242a",
        },
        background: {
            default: "#f5f7fb",
            paper: "#ffffff",
        },
        text: {
            primary: "#131416",
            secondary: "#5d5f60",
        },
        divider: "#e8eaec",
    },
    shape: {
        borderRadius: 8,
    },
    components: {
        MuiPaper: {
            defaultProps: {
                elevation: 0,
            },
            styleOverrides: {
                root: {
                    backgroundImage: "none",
                },
            },
        },
        MuiButton: {
            defaultProps: {
                disableElevation: true,
            },
            styleOverrides: {
                root: {
                    textTransform: "none",
                    fontWeight: 600,
                    borderRadius: 6,
                },
            },
        },
        MuiMenu: {
            styleOverrides: {
                paper: {
                    borderRadius: 10,
                    border: "1px solid #e8eaec",
                    marginTop: 6,
                },
            },
        },
        MuiTooltip: {
            styleOverrides: {
                tooltip: {
                    backgroundColor: "#131416",
                    color: "#ffffff",
                    fontSize: "12px",
                    fontWeight: 500,
                    borderRadius: 6,
                },
                arrow: {
                    color: "#131416",
                },
            },
        },
    },
};

export default createTheme(theme);
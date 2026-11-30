require("dotenv").config();

module.exports = {
    port: Number(process.env.SCRAPER_API_PORT) || 3000,

    urls: {
        login: "https://academico.ucb.edu.bo/AcademicoNacional/login",
        oferta: "https://academico.ucb.edu.bo/AcademicoNacional/administracion/ofertaDeMaterias"
    },

    browser: {
        headless: false,
        args: [
            "--no-sandbox",
            "--kiosk",
            "--start-fullscreen",
            "--disable-infobars",
            "--disable-session-crashed-bubble"
        ]
    }
};

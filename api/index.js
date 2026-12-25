const app = require("../src/app");
const { sequelize } = require("../src/models");

let dbConnection;

module.exports = async (req, res) => {
    try {
        if (!dbConnection) {
            dbConnection = sequelize.authenticate().catch((error) => {
                dbConnection = null;
                throw error;
            });
        }

        await dbConnection;

        return app(req, res);
    } catch (error) {
        console.error("Backend startup/database error:", error.message);

        return res.status(503).json({
            success: false,
            message: "Backend or database connection unavailable",
        });
    }
};
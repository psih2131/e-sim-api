import { EsimService } from '../services/esimService.js';

class EsimController {

    constructor() {
        this.esimService = new EsimService();
    }

    async getRegions(req, res, next) {
        try {
            // const { email, password } = req.body;
            const data = await this.esimService.getRegionsService();
            return res.status(200).json({ success: true, data });

        } catch (error) {
            next(error);
        }
    }

    async getCountryTariffSummary(req, res, next) {
        try {
            const data = await this.esimService.getCountryTariffSummary();
            return res.status(200).json({ success: true, data });
        } catch (error) {
            next(error);
        }
    }

    async getSingleRegionServiceList(req, res, next) {
        try {
            const source = { ...req.query, ...req.body }
            const params = {
                ...source,
                locationCode: source.locationCode || req.params.regionId,
            };
            const data = await this.esimService.getSingleRegionServiceList(params);
            return res.status(200).json({ success: true, data });
        } catch (error) {
            next(error);
        }
    }
}

const esimController = new EsimController();

export { EsimController, esimController };

import express from 'express';
import {esimController} from '../controllers/esimController.js';

const router = express.Router();

router.get('/regions', esimController.getRegions.bind(esimController));
router.get('/country-tariff-summary', esimController.getCountryTariffSummary.bind(esimController));
router.get('/single-region-service-list', esimController.getSingleRegionServiceList.bind(esimController));
router.post('/single-region-service-list', esimController.getSingleRegionServiceList.bind(esimController));

router.get('/single-region-service-list/:regionId', esimController.getSingleRegionServiceList.bind(esimController));

export default router;

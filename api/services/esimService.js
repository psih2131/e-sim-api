const LOCATION_LIST_URL = 'https://api.esimaccess.com/api/v1/open/location/list';
const ALL_DATA_PACKAGE_URL = 'https://api.esimaccess.com/api/v1/open/package/list';

const REGION_BY_CONTINENT = {
    Europe: 'europe',
    Asia: 'asia',
    Africa: 'africa',
    'South America': 'south-america',
    'North America': 'north-america',
    Oceania: 'australia',
};
import redis from '../../db/redis.js';

class EsimService {

    constructor() {
        this.redis = redis;
    }
    async getRegionsService() {
        try {
            const accessCode = process.env.ESIM_ACCESS_CODE;

            if (!accessCode) {
                throw new Error('ESIM_ACCESS_CODE is not set');
            }

            const response = await fetch(LOCATION_LIST_URL, {
                method: 'POST',
                headers: {
                    'RT-AccessCode': accessCode,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    "type": 2
                }),
            });

            const data = await response.json();

            if (!response.ok || data?.success === false) {
                throw new Error(data?.errorMsg || `eSIM Access request failed with status ${response.status}`);
            }
            
            const locationList = []

            if (data?.obj?.locationList) {
                for(let i = 0; i < data?.obj?.locationList?.length; i++) {
                    if (data.obj.locationList[i].type === 1) {
                        locationList.push(data.obj.locationList[i])
                    }
                    else{
                        continue
                    }
                }
            }
            return locationList;
        } catch (error) {
            throw error;
        }
    }
    

    // Proxy for eSIM Access POST /package/list. All filters are optional.
    async getSingleRegionServiceList(params = {}) {
        try {
            const accessCode = process.env.ESIM_ACCESS_CODE;

            if (!accessCode) {
                throw new Error('ESIM_ACCESS_CODE is not set');
            }

            const body = {};
            const allowedParams = ['locationCode', 'type', 'packageCode', 'slug', 'iccid', 'dataType'];

            for (const key of allowedParams) {
                const value = params[key];

                if (value === undefined || value === null || value === '') {
                    continue;
                }

                body[key] = key === 'locationCode'
                    ? String(value).toUpperCase()
                    : String(value);
            }

            const response = await fetch(ALL_DATA_PACKAGE_URL, {
                method: 'POST',
                headers: {
                    'RT-AccessCode': accessCode,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(body),
            });
            const data = await response.json();

            if (!response.ok || data?.success === false) {
                throw new Error(data?.errorMsg || `eSIM Access request failed with status ${response.status}`);
            }

            return data?.obj?.packageList;

        } catch (error) {
            throw error;
        }

    }

    async getCountryRegionMap() {
        const accessCode = process.env.ESIM_ACCESS_CODE;

        if (!accessCode) {
            throw new Error('ESIM_ACCESS_CODE is not set');
        }

        const response = await fetch(LOCATION_LIST_URL, {
            method: 'POST',
            headers: {
                'RT-AccessCode': accessCode,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({}),
        });
        const data = await response.json();

        if (!response.ok || data?.success === false) {
            throw new Error(data?.errorMsg || `eSIM Access request failed with status ${response.status}`);
        }

        const regionMap = {};
        const locationList = data?.obj?.locationList || [];

        for (let i = 0; i < locationList.length; i++) {
            const item = locationList[i];

            if (item.type !== 1) {
                continue;
            }

            const code = String(item.code || '').toUpperCase();

            if (!code) {
                continue;
            }

            regionMap[code] = REGION_BY_CONTINENT[item.continent] || null;
        }

        return regionMap;
    }

    async getCountryTariffSummary() {
        try {
            // Проверяем, есть ли данные в Redis
            const cachedData = await this.redis.get('countryTariffSummary');
            // Если данные есть, возвращаем их
            if (cachedData) {
                return JSON.parse(cachedData)
            }
            // Если данных нет, получаем их из API
            const packageList = await this.getSingleRegionServiceList();
            const regionMap = await this.getCountryRegionMap();
            const countries = {};

            for (let i = 0; i < packageList.length; i++) {
                const item = packageList[i];
                const location = String(item.location || '');

                if (!location || location.includes(',') || location.startsWith('!')) {
                    continue;
                }

                const code = location.toUpperCase();

                if (!/^[A-Z]{2}$/.test(code)) {
                    continue;
                }

                if (!countries[code]) {
                    countries[code] = {
                        code,
                        name: code,
                        region: regionMap[code] || null,
                        tariffCount: 0,
                        minDuration: null,
                        maxDuration: null,
                        minPrice: null,
                        maxPrice: null,
                        minVolume: null,
                        maxVolume: null,
                    };
                }

                const country = countries[code];
                country.tariffCount += 1;

                const networkList = item.locationNetworkList || [];

                for (let j = 0; j < networkList.length; j++) {
                    if (networkList[j].locationCode === code && networkList[j].locationName) {
                        country.name = networkList[j].locationName;
                        break;
                    }
                }

                const duration = Number(item.duration);

                if (item.durationUnit === 'DAY' && Number.isFinite(duration)) {
                    if (country.minDuration === null || duration < country.minDuration) {
                        country.minDuration = duration;
                    }
                    if (country.maxDuration === null || duration > country.maxDuration) {
                        country.maxDuration = duration;
                    }
                }

                const price = Number(item.retailPrice ?? item.price);

                if (Number.isFinite(price)) {
                    if (country.minPrice === null || price < country.minPrice) {
                        country.minPrice = price;
                    }
                    if (country.maxPrice === null || price > country.maxPrice) {
                        country.maxPrice = price;
                    }
                }

                const volume = Number(item.volume);

                if (Number.isFinite(volume)) {
                    if (country.minVolume === null || volume < country.minVolume) {
                        country.minVolume = volume;
                    }
                    if (country.maxVolume === null || volume > country.maxVolume) {
                        country.maxVolume = volume;
                    }
                }
            }

            const list = [];

            for (const code in countries) {
                list.push(countries[code]);
            }

            list.sort(function (a, b) {
                return a.name.localeCompare(b.name);
            });

            // Сохраняем данные в Redis
            await this.redis.set('countryTariffSummary', JSON.stringify(list), { EX: 60 * 60 * 24 });

            return list;
        } catch (error) {
            throw error;
        }
    }
}

export { EsimService };

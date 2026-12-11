import SpecialObject from "./special-object";
import SceneryParserLog from '../parsing/scenery-parser-log';
import SceneryParserReporter from '../parsing/scenery-parser-reporter';
import { ProblemDetail } from '../problems/problem-enums';
import Constants from '../../helpers/constants';

export default class SceneryInfo extends SpecialObject {
    name;
    version;
    description;
    link;
    author;
    main_signalbox;
    uuid;
    infoVersion;
    type = "SceneryInfo";

    constructor(name, version, description, link, author, main_signalbox, uuid, infoVersion) {
        super();
        Object.assign(this, {
            name,
            version,
            description,
            link,
            author,
            main_signalbox,
            uuid,
            infoVersion
        });
    }

    static fromText(text) {
        const values = text.split(";");

        if(!values[0].startsWith("scv")) {
            SceneryParserLog.error('invalidSceneryInfo', `Invalid scenery info header: ${text}`);
            return null;
        }

        const infoVersion = parseInt(values[0].split("v")[1]);
        if(!infoVersion || infoVersion < Constants.parser.sceneryInfoVersionMin || infoVersion > Constants.parser.sceneryInfoVersionMax) {
            const supportedVersions = `${Constants.parser.sceneryInfoVersionMin}-${Constants.parser.sceneryInfoVersionMax}`;
            SceneryParserReporter.warn('invalidSceneryInfoVersion', `Unsupported scenery info version: ${values[0]}. Expected: ${supportedVersions}`, {
                details: {
                    [ProblemDetail.FORMAT_VERSION]: values[0],
                    [ProblemDetail.SUPPORTED_VERSIONS]: supportedVersions,
                },
            });
        }

        const sceneryInfo = new SceneryInfo(
            values[1], // name
            parseInt(values[2]), // version
            values[3], // description
            values[4], // link
            values[5], // author
            values[6], // main_signalbox
            values[7],  // uuid
            infoVersion
        );

        return sceneryInfo;
    }
}
import Constants from "./constants";

export default class ScreenHelper {
    static isSmallScreen() {
        return window.innerWidth < Constants.smallScreenWidthThreshold;
    }
}

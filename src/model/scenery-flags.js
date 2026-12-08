export default class SceneryFlags {
    useQuaternionRotation = false;

    setFromSceneryInfo(sceneryInfo) {
        if (!sceneryInfo) return;

        this.useQuaternionRotation = sceneryInfo.infoVersion >= 32;
    }
}

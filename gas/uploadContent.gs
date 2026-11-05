const CLOUD_BASE_URL = 'https://viewing-guide-new-version.pages.dev';
const ADMIN_PASSWORD_PROPERTY = 'ADMIN_PASSWORD';

function uploadContent(data) {
  const password = PropertiesService.getScriptProperties().getProperty(ADMIN_PASSWORD_PROPERTY);
  if (!password) {
    throw new Error('スクリプトプロパティ ' + ADMIN_PASSWORD_PROPERTY + ' が設定されていません');
  }

  const loginResponse = UrlFetchApp.fetch(CLOUD_BASE_URL + '/api/admin/login', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ password: password }),
    muteHttpExceptions: true
  });

  const login = JSON.parse(loginResponse.getContentText());
  if (!login.success || !login.token) {
    throw new Error('ログインに失敗しました: ' + loginResponse.getResponseCode() + ' ' + loginResponse.getContentText());
  }

  const saveResponse = UrlFetchApp.fetch(CLOUD_BASE_URL + '/api/content', {
    method: 'put',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + login.token },
    payload: JSON.stringify({ data: data }),
    muteHttpExceptions: true
  });

  const saved = JSON.parse(saveResponse.getContentText());
  if (!saved.success) {
    throw new Error('保存に失敗しました: ' + saveResponse.getResponseCode() + ' ' + saveResponse.getContentText());
  }

  return saved.updatedAt;
}

function uploadProjectsAndSchedules(projects, schedules) {
  return uploadContent({ projects: projects, schedules: schedules });
}

function fetchCloudContent() {
  const response = UrlFetchApp.fetch(CLOUD_BASE_URL + '/api/content', {
    method: 'get',
    muteHttpExceptions: true
  });
  return JSON.parse(response.getContentText());
}

function testUpload() {
  const updatedAt = uploadContent({
    dates: '2026年9月18日(金)・9月19日(土)'
  });
  Logger.log('保存しました: ' + updatedAt);
}

function testFetch() {
  const result = fetchCloudContent();
  Logger.log(JSON.stringify(result).slice(0, 2000));
}

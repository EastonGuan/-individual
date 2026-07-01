/**
 * Loon 百度直连 自定义 HTTP 代理脚本
 * 用法（[Proxy] 里加一行）：
 * 百度直连 = custom, 180.101.50.208, 443, script-path=你的脚本URL, tag=baidu
 *   - 第2个参数：cloudnproxy.baidu.com 解析出的任意 IP（itdog.cn 上查）
 *   - 第3个参数：端口固定 443
 */

// ==== 可修改的参数（失效时更新这里）====
const BAIDU_HOST = "ascdn.baidu.com"
const X_T5_AUTH  = "1951164069"
const BAIDU_UA   = "okhttp/3.11.0 SP-engine/2.71.0 Dalvik/2.1.0 (Linux; U; Android 9; HMA-AL00 Build/PQ3B.190801.002) baiduboxapp/13.33.0.11 (Baidu; P1 9)"
// =====================================

let HTTP_STATUS_INVALID = -1
let HTTP_STATUS_CONNECTED = 0
let HTTP_STATUS_WAITRESPONSE = 1
let HTTP_STATUS_FORWARDING = 2
var httpStatus = HTTP_STATUS_INVALID

function tunnelDidConnected() {
    if ($session.proxy.isTLS) {
        // 百度直连一般不与代理做 TLS，这里留作兼容
    } else {
        _writeHttpHeader()
        httpStatus = HTTP_STATUS_CONNECTED
    }
    return true
}

function tunnelTLSFinished() {
    _writeHttpHeader()
    httpStatus = HTTP_STATUS_CONNECTED
    return true
}

function tunnelDidRead(data) {
    if (httpStatus == HTTP_STATUS_WAITRESPONSE) {
        // 假定握手成功（返回 200），开始转发
        httpStatus = HTTP_STATUS_FORWARDING
        $tunnel.established($session)
        return null
    } else if (httpStatus == HTTP_STATUS_FORWARDING) {
        return data
    }
}

function tunnelDidWrite() {
    if (httpStatus == HTTP_STATUS_CONNECTED) {
        httpStatus = HTTP_STATUS_WAITRESPONSE
        $tunnel.readTo($session, "\x0D\x0A\x0D\x0A") // 读到 \r\n\r\n 为止
        return false
    }
    return true
}

function tunnelDidClose() {
    return true
}

// 关键：构造带百度校验头的 CONNECT 请求
function _writeHttpHeader() {
    let conHost = $session.conHost
    let conPort = $session.conPort

    var header =
        `CONNECT ${conHost}:${conPort} HTTP/1.1\r\n` +
        `Host: ${BAIDU_HOST}\r\n` +
        `X-T5-Auth: ${X_T5_AUTH}\r\n` +
        `Proxy-Connection: Keep-Alive\r\n` +
        `User-Agent: ${BAIDU_UA}\r\n\r\n`

    $tunnel.write($session, header)
}
import asyncio
import websockets
import json

# 简化的WebSocket服务器测试
async def test_handler(websocket, path):
    print(f"客户端连接: {websocket.remote_address}")
    try:
        async for message in websocket:
            print(f"收到消息: {message}")
            # 发送测试响应
            response = {
                "type": "home_data",
                "data": {
                    "rooms": [{"id": "test", "name": "测试房间"}],
                    "devices": [{"id": "test", "name": "测试设备", "type": "light", "status": True}]
                }
            }
            await websocket.send(json.dumps(response))
    except websockets.exceptions.ConnectionClosed:
        print("客户端断开连接")

async def main():
    print("启动测试WebSocket服务器在端口8766...")
    async with websockets.serve(test_handler, "localhost", 8766):
        print("WebSocket服务器已启动")
        await asyncio.Future()  # 保持运行

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("服务器已停止")
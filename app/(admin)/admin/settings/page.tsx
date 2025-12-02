import prisma from '@/lib/prisma'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { SystemSettingsForm } from '@/components/admin/system-settings-form'

async function getSettings() {
  let settings = await prisma.systemSettings.findFirst()

  if (!settings) {
    // デフォルト設定を作成
    settings = await prisma.systemSettings.create({
      data: {
        spreadMarkup: 5,      // 0.5pips
        commission: 0,        // 無料
        maxLeverage: 500,
        minLotSize: 10,       // 0.01ロット
        maxLotSize: 100000,   // 100ロット
        tradingEnabled: true,
        maintenanceMode: false,
      },
    })
  }

  return settings
}

export default async function SettingsAdminPage() {
  const settings = await getSettings()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">システム設定</h1>
        <p className="text-gray-500">取引条件とシステム設定の管理</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 取引設定 */}
        <Card>
          <CardHeader>
            <CardTitle>取引設定</CardTitle>
          </CardHeader>
          <CardContent>
            <SystemSettingsForm settings={settings} />
          </CardContent>
        </Card>

        {/* 設定説明 */}
        <Card>
          <CardHeader>
            <CardTitle>設定項目の説明</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <h4 className="font-medium text-gray-300">スプレッドマークアップ</h4>
              <p className="text-gray-500">
                原価スプレッドに加算するマークアップ。0.1pips単位で設定。
                例: 5 = 0.5pips
              </p>
            </div>
            <div>
              <h4 className="font-medium text-gray-300">手数料</h4>
              <p className="text-gray-500">
                1ロットあたりの手数料（円）。0 = 無料。
              </p>
            </div>
            <div>
              <h4 className="font-medium text-gray-300">最大レバレッジ</h4>
              <p className="text-gray-500">
                ユーザーが選択できる最大レバレッジ倍率。
              </p>
            </div>
            <div>
              <h4 className="font-medium text-gray-300">最小ロットサイズ</h4>
              <p className="text-gray-500">
                注文可能な最小ロット数。×1000で保存。
                例: 10 = 0.01ロット
              </p>
            </div>
            <div>
              <h4 className="font-medium text-gray-300">最大ロットサイズ</h4>
              <p className="text-gray-500">
                1注文あたりの最大ロット数。×1000で保存。
                例: 100000 = 100ロット
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

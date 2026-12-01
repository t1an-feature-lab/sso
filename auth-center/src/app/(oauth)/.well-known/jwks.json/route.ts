import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export function GET() {
  return NextResponse.json({
    keys: [
      {
        // 钥匙类型，RS256 固定写 RSA
        kty: 'RSA',
        // 标明这把公钥允许做什么。sig 表示它只用于签名和验签，也就是验证 ID Token 上的 RS256 签名
        use: 'sig',
        // 使用算法，与发现文档一致，写 RS256
        alg: 'RS256',
        // 钥匙的编号，ID Token 头部带同一个编号，接入方才知道用清单里的哪一把
        kid: 'd25f2abf4e9e56302dfc23aebd7819c9178ff05f',
        // RSA 公钥的模数
        n: 'qTM4gKIQujB2TzBFnFseNZtgHquhtxBtcn0pBSKlkgt23hk7nJ8pHlJsjO3qHQkwteIBUM8uhUW-XUpnlP42zb57fIajgG3oCmBDKI1qAL82E2qTrTusFEv0uC3PQL7pgcfXSIAxvE_H-793pun6rQJCpoVEhFlVSB1122mRvkfRE9HL0-rGAO5ppEaZ11UwpCBxL_67vpGcV9s2vT4V-9zBSZUjQ9qttvTP0reZC2fkeJZt5wpAJbycXPhvPAy8Nx0F2Wsi5tl99nuLaFzLaI64LNAHKJxb2rtFuJm2_N4Ua7F2RECmkyOCmhGZ7QIcVjos3PMRgaQ7DT0GH11TYQ',
        // RSA 公钥的指数。n 和 e 合在一起就是公钥
        e: 'AQAB'
      }
    ]
  })
}

import { MDXProvider } from '@mdx-js/react'
import type { MDXComponents } from 'mdx/types'
import type { ReactNode } from 'react'
import { CodeBlock } from './CodeBlock'
import { LinkCard } from '../embeds/LinkCard'
import { XPost } from '../embeds/XPost'
import { Callout } from '../embeds/Callout'
import { Photo } from '../embeds/Photo'
import { ZoomImage } from '../embeds/ZoomImage'
import { useLocale } from '../../lib/i18n/locale'
import { getDict } from '../../lib/i18n/dict'
import './article.css'

function createHeading(Tag: 'h2' | 'h3') {
  return function Heading({
    children,
    ...props
  }: React.HTMLAttributes<HTMLHeadingElement>) {
    const dict = getDict(useLocale())
    return (
      <Tag {...props}>
        {children}
        {props.id ? (
          <a
            href={`#${props.id}`}
            className="heading-anchor bare"
            aria-label={dict.toc.anchor}
          >
            #
          </a>
        ) : null}
      </Tag>
    )
  }
}

export const articleComponents: MDXComponents = {
  pre: (props) => <CodeBlock {...props} />,
  img: ZoomImage,
  h2: createHeading('h2'),
  h3: createHeading('h3'),
  LinkCard,
  XPost,
  Callout,
  Photo,
  ZoomImage,
}

export function Article({ children }: { children: ReactNode }) {
  return (
    <div className="article-prose">
      <MDXProvider components={articleComponents}>{children}</MDXProvider>
    </div>
  )
}

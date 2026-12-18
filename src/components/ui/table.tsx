import * as React from "react"
import { cn } from "cn"

function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div data-slot="table-container" className="table-wrap">
      <table data-slot="table" className={cn("data-table", className)} {...props} />
    </div>
  )
}

const TableHeader = (props: React.ComponentProps<"thead">) => <thead data-slot="table-header" {...props} />
const TableBody = (props: React.ComponentProps<"tbody">) => <tbody data-slot="table-body" {...props} />
const TableRow = (props: React.ComponentProps<"tr">) => <tr data-slot="table-row" {...props} />
const TableHead = (props: React.ComponentProps<"th">) => <th data-slot="table-head" {...props} />
const TableCell = (props: React.ComponentProps<"td">) => <td data-slot="table-cell" {...props} />

export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell }

export default function CollectionFolder({ collection }: { collection: { id: string; name?: string } }) {
  return <span>{collection.name ?? "Collection"}</span>;
}

<script setup lang="ts">
  /**
   * Nó recursivo da árvore de instituições (SPEC PG-019 §10/EM-6):
   * hierarquia derivada de parent_public_id — nenhum nível hardcoded.
   */
  import type { InstitutionTreeNode } from '~/composables/useInstitutionsApi'

  const props = defineProps<{ node: InstitutionTreeNode }>()
</script>

<template>
  <li>
    <span class="inst-tree__node">
      {{ props.node.institution.type.label }} · {{ props.node.institution.name }}
      <small class="inst-tree__depth">Nível {{ props.node.institution.path_depth }}</small>
    </span>
    <ul v-if="props.node.children.length > 0">
      <InstitutionsTreeNode
        v-for="child in props.node.children"
        :key="child.institution.public_id"
        :node="child"
      />
    </ul>
  </li>
</template>

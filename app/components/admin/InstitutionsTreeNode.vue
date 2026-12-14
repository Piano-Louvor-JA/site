<script setup lang="ts">
  /**
   * Nó recursivo da árvore de instituições (SPEC PG-019 §10/EM-6):
   * hierarquia derivada de parent_public_id — nenhum nível hardcoded.
   */
  import type { InstitutionTreeNode } from '~/composables/useInstitutionsApi'

  defineProps<{ node: InstitutionTreeNode }>()
</script>

<template>
  <li>
    <span class="inst-tree__node">
      {{ node.institution.type.label }} · {{ node.institution.name }}
      <small class="inst-tree__depth">Nível {{ node.institution.path_depth }}</small>
    </span>
    <ul v-if="node.children.length > 0">
      <InstitutionsTreeNode
        v-for="child in node.children"
        :key="child.institution.public_id"
        :node="child"
      />
    </ul>
  </li>
</template>
